import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const outputDirectory = new URL('../public/icons/', import.meta.url)
mkdirSync(outputDirectory, { recursive: true })

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const name = Buffer.from(type)
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])))
  return Buffer.concat([length, name, data, checksum])
}

function insideRoundedSquare(x, y, size, radius) {
  const cx = Math.max(radius, Math.min(size - radius, x))
  const cy = Math.max(radius, Math.min(size - radius, y))
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2
}

function getIconColors(size, maskable, scale) {
  const highSize = size * scale
  const center = highSize / 2
  const rotation = -Math.PI / 4
  const orbitX = highSize * 0.29
  const orbitY = highSize * 0.145
  const satelliteAngle = Math.PI / 2
  const satelliteX = orbitX * Math.cos(satelliteAngle)
  const satelliteY = orbitY * Math.sin(satelliteAngle)
  return {
    background: maskable ? [16, 29, 54] : [52, 120, 246],
    foreground: [255, 255, 255],
    accent: maskable ? [113, 190, 255] : [255, 215, 112],
    center,
    orbitX,
    orbitY,
    rotation,
    stroke: highSize * 0.022,
    centerRadius: highSize * 0.065,
    satelliteRadius: highSize * 0.034,
    satellite: [center + satelliteX * Math.cos(rotation) - satelliteY * Math.sin(rotation), center + satelliteX * Math.sin(rotation) + satelliteY * Math.cos(rotation)],
  }
}

function colorAt(x, y, size, scale, maskable, colors) {
  const rounded = maskable || insideRoundedSquare(x / scale, y / scale, size, size * 0.22)
  if (!rounded) return [0, 0, 0, 0]
  const dx = x - colors.center
  const dy = y - colors.center
  const localX = dx * Math.cos(colors.rotation) + dy * Math.sin(colors.rotation)
  const localY = -dx * Math.sin(colors.rotation) + dy * Math.cos(colors.rotation)
  const ellipseDistance = Math.abs(Math.hypot(localX / colors.orbitX, localY / colors.orbitY) - 1) * Math.min(colors.orbitX, colors.orbitY)
  if (Math.hypot(x - colors.satellite[0], y - colors.satellite[1]) <= colors.satelliteRadius) return colors.accent
  if (ellipseDistance <= colors.stroke || Math.hypot(dx, dy) <= colors.centerRadius) return colors.foreground
  return colors.background
}

function renderHighResolution(size, maskable, scale, colors) {
  const highSize = size * scale
  const pixels = Buffer.alloc((highSize * 4 + 1) * highSize)
  for (let y = 0; y < highSize; y += 1) {
    const rowOffset = y * (highSize * 4 + 1)
    for (let x = 0; x < highSize; x += 1) {
      const color = colorAt(x, y, size, scale, maskable, colors)
      const offset = rowOffset + 1 + x * 4
      pixels[offset] = color[0]
      pixels[offset + 1] = color[1]
      pixels[offset + 2] = color[2]
      pixels[offset + 3] = color[3] ?? 255
    }
  }
  return pixels
}

function averagePixel(pixels, x, y, size, highSize, scale) {
  const totals = [0, 0, 0, 0]
  for (let subY = 0; subY < scale; subY += 1) {
    for (let subX = 0; subX < scale; subX += 1) {
      const sample = (y * scale + subY) * (highSize * 4 + 1) + 1 + (x * scale + subX) * 4
      for (let channel = 0; channel < 4; channel += 1) totals[channel] += pixels[sample + channel]
    }
  }
  return totals.map((total) => Math.round(total / (scale * scale)))
}

function downsample(pixels, size, scale) {
  const highSize = size * scale
  const output = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y += 1) {
    const rowOffset = y * (size * 4 + 1)
    for (let x = 0; x < size; x += 1) {
      const color = averagePixel(pixels, x, y, size, highSize, scale)
      const offset = rowOffset + 1 + x * 4
      for (let channel = 0; channel < 4; channel += 1) output[offset + channel] = color[channel]
    }
  }
  return output
}

function encodePng(size, pixels) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function drawIcon(size, maskable) {
  const scale = 4
  const colors = getIconColors(size, maskable, scale)
  const highResolution = renderHighResolution(size, maskable, scale, colors)
  return encodePng(size, downsample(highResolution, size, scale))
}

for (const size of [192, 512]) {
  for (const maskable of [false, true]) {
    const suffix = maskable ? '-maskable' : ''
    const file = new URL(`icon${suffix}-${size}.png`, outputDirectory)
    writeFileSync(file, drawIcon(size, maskable))
  }
}