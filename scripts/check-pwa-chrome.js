import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const origin = process.env.PWA_URL || 'http://localhost:4173/'
const chromePath = process.env.CHROME_PATH || join(process.env.PROGRAMFILES || String.raw`C:\Program Files`, 'Google', 'Chrome', 'Application', 'chrome.exe')
const profilePath = mkdtempSync(join(tmpdir(), 'myorbit-chrome-pwa-'))
let chrome
let browserSocket
let pageSocket
let commandId = 0

function send(socket, method, params = {}) {
  const id = ++commandId
  return new Promise((resolve, reject) => {
    const handleMessage = (event) => {
      const message = JSON.parse(event.data)
      if (message.id !== id) return
      socket.removeEventListener('message', handleMessage)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
    }
    socket.addEventListener('message', handleMessage)
    socket.send(JSON.stringify({ id, method, params }))
  })
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url)
    socket.addEventListener('open', () => resolve(socket), { once: true })
    socket.addEventListener('error', () => reject(new Error(`Could not connect to Chrome DevTools at ${url}`)), { once: true })
  })
}

function waitForEvent(socket, method) {
  return new Promise((resolve) => {
    const handleMessage = (event) => {
      const message = JSON.parse(event.data)
      if (message.method !== method) return
      socket.removeEventListener('message', handleMessage)
      resolve(message.params)
    }
    socket.addEventListener('message', handleMessage)
  })
}

async function getDevToolsUrl() {
  const output = []
  const endpoint = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Chrome did not start its DevTools endpoint.')), 15000)
    chrome.stderr.on('data', (data) => {
      output.push(data.toString())
      const match = /DevTools listening on (ws:\/\/[^\s]+)/.exec(output.join(''))
      if (match) {
        clearTimeout(timeout)
        resolve(match[1])
      }
    })
    chrome.once('error', reject)
    chrome.once('exit', (code) => reject(new Error(`Chrome exited before test setup (code ${code}).`)))
  })
  return endpoint
}

try {
  chrome = spawn(chromePath, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0',
    `--user-data-dir=${profilePath}`, origin,
  ], { stdio: ['ignore', 'ignore', 'pipe'] })

  const browserUrl = await getDevToolsUrl()
  const port = new URL(browserUrl).port
  const targetsResponse = await fetch(`http://127.0.0.1:${port}/json/list`)
  const targets = await targetsResponse.json()
  const target = targets.find((entry) => entry.type === 'page' && entry.url.startsWith(origin))
  if (!target) throw new Error('Chrome opened without a page target for the PWA URL.')

  browserSocket = await connect(browserUrl)
  pageSocket = await connect(target.webSocketDebuggerUrl)
  const consoleErrors = []
  pageSocket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data)
    if (message.method === 'Runtime.exceptionThrown') consoleErrors.push(message.params.exceptionDetails.text)
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      consoleErrors.push(message.params.args.map((argument) => argument.value || argument.description || '').join(' '))
    }
  })

  await send(pageSocket, 'Page.enable')
  await send(pageSocket, 'Runtime.enable')
  await send(pageSocket, 'Log.enable')
  const pageLoaded = waitForEvent(pageSocket, 'Page.loadEventFired')
  await send(pageSocket, 'Page.navigate', { url: origin })
  await pageLoaded

  const manifest = await send(pageSocket, 'Page.getAppManifest')
  const installability = await send(pageSocket, 'Page.getInstallabilityErrors')
  const serviceWorker = await send(pageSocket, 'Runtime.evaluate', {
    expression: "new Promise(resolve => { const finish = () => navigator.serviceWorker.ready.then(registration => resolve({scope: registration.scope, state: registration.active?.state, controlled: Boolean(navigator.serviceWorker.controller)})); if (navigator.serviceWorker.controller) finish(); else { navigator.serviceWorker.addEventListener('controllerchange', finish, {once:true}); setTimeout(finish, 10000); } })",
    awaitPromise: true,
    returnByValue: true,
  })
  const pageState = await send(pageSocket, 'Runtime.evaluate', {
    expression: `Promise.all(['/manifest.webmanifest','/sw.js','/icons/icon-192.png','/icons/icon-512.png','/icons/icon-maskable-192.png','/icons/icon-maskable-512.png'].map(async path => ({path,status:(await fetch(path)).status})))`,
    awaitPromise: true,
    returnByValue: true,
  })
  const userAgent = await send(pageSocket, 'Runtime.evaluate', { expression: 'navigator.userAgent', returnByValue: true })
  const onlineReload = waitForEvent(pageSocket, 'Page.loadEventFired')
  await send(pageSocket, 'Page.reload', { ignoreCache: true })
  await onlineReload
  const appReadyExpression = "new Promise(resolve => { let observer; const finish = value => { clearTimeout(timer); observer?.disconnect(); resolve(value); }; const check = () => { const text = document.body.innerText; if (text.includes('Good morning') || text.includes('Good afternoon') || text.includes('Good evening') || text.includes('Log in to MyOrbit') || text.includes('Create your account')) finish(true); }; observer = new MutationObserver(check); observer.observe(document.body, {childList:true,subtree:true,characterData:true}); const timer = setTimeout(() => finish(false), 10000); check(); })"
  const onlineApp = await send(pageSocket, 'Runtime.evaluate', { expression: appReadyExpression, awaitPromise: true, returnByValue: true })
  await send(pageSocket, 'Network.enable')
  await send(pageSocket, 'Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  const offlineReload = waitForEvent(pageSocket, 'Page.loadEventFired')
  await send(pageSocket, 'Page.reload')
  await offlineReload
  const offlineAppReady = await send(pageSocket, 'Runtime.evaluate', { expression: appReadyExpression, awaitPromise: true, returnByValue: true })
  const offlineApp = await send(pageSocket, 'Runtime.evaluate', { expression: "({title: document.title, dashboardRendered: document.body.innerText.includes('Good morning') || document.body.innerText.includes('Good afternoon') || document.body.innerText.includes('Good evening'), loginRendered: document.body.innerText.includes('Log in to MyOrbit')})", returnByValue: true })
  const report = {
    browser: userAgent.result.value,
    manifestUrl: manifest.url,
    manifestErrors: manifest.errors,
    installabilityErrors: installability.installabilityErrors,
    serviceWorker: serviceWorker.result.value,
    urlStatuses: pageState.result.value,
    onlineAppRendered: onlineApp.result.value,
    offlineAppRendered: offlineAppReady.result.value,
    offlineApp: offlineApp.result.value,
    consoleErrors,
  }
  console.log(JSON.stringify(report, null, 2))
  if (report.manifestErrors.length || report.installabilityErrors.length || report.consoleErrors.length || report.urlStatuses.some((entry) => entry.status !== 200) || report.serviceWorker.state !== 'activated' || !report.serviceWorker.controlled || !report.onlineAppRendered || !report.offlineAppRendered || (!report.offlineApp.dashboardRendered && !report.offlineApp.loginRendered)) process.exitCode = 1
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  browserSocket?.close()
  pageSocket?.close()
  if (chrome?.exitCode === null) {
    chrome.kill()
    await new Promise((resolve) => chrome.once('exit', resolve))
  }
  rmSync(profilePath, { recursive: true, force: true })
}