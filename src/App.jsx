import { lazy, Suspense, useEffect, useState } from 'react'
import { ChevronDown, Menu, Moon, RefreshCw, Search, Sun } from 'lucide-react'
import Sidebar from './components/Sidebar.jsx'
import Modal from './components/Modal.jsx'
import { useAuth } from './context/AuthContext.jsx'
import { useData } from './context/DataContext.jsx'
import { supabase } from './services/supabase.js'
import { sections } from './data/sections.js'

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const CollectionPage = lazy(() => import('./pages/CollectionPage.jsx'))
const Insights = lazy(() => import('./pages/Insights.jsx'))
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'))
const profileFields = [{ name: 'name', label: 'Display name', required: true, placeholder: 'How should MyOrbit address you?' }]

async function saveProfile(values, updateProfile) {
  const name = values.name.trim()
  if (!name) {
    throw new Error('Enter a display name.')
  }
  const result = await updateProfile(name)
  if (result.error) {
    throw result.error
  }
}

export default function App() {
  const { user, ready, configured, recovery, signOut, updateProfile } = useAuth()
  const { error, refresh } = useData()
  const [active, setActive] = useState('overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [dark, setDark] = useState(() => localStorage.getItem('myorbit:theme') === 'dark')
  const [search, setSearch] = useState('')
  const [quickAddCollection, setQuickAddCollection] = useState('')
  const [notice, setNotice] = useState('')
  const [profileOpen, setProfileOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('myorbit:theme', dark ? 'dark' : 'light')
  }, [dark])
  useEffect(() => {
    if (error) setNotice(error)
  }, [error])
  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(''), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const quickAdd = (collection) => {
    setActive(collection)
    setQuickAddCollection(collection)
  }
  const handleSignOut = async () => {
    try {
      const { error: signOutError } = await signOut()
      if (signOutError) setNotice(signOutError.message || 'Could not log out. Please try again.')
    } catch (error_) {
      setNotice(error_.message || 'Could not log out. Please try again.')
    }
  }
  const title = sections.find((section) => section.id === active)?.label || 'Overview'
  let pageContent
  if (active === 'overview') pageContent = <Dashboard onNavigate={setActive} onQuickAdd={quickAdd} user={user} />
  else if (active === 'insights') pageContent = <Insights />
  else pageContent = <CollectionPage collection={active} searchTerm={search} quickAdd={quickAddCollection === active} onQuickAddHandled={() => setQuickAddCollection('')} />
  if (!ready) return <div className="boot-screen"><span className="brand-mark"><i /><b /></span><span>Finding your orbit...</span></div>
  if (configured && (!user || recovery)) return <Suspense fallback={<div className="boot-screen">Opening your account...</div>}><AuthPage recovery={recovery} /></Suspense>
  if (authOpen) return <Suspense fallback={<div className="boot-screen">Opening your account...</div>}><AuthPage onContinueLocal={() => setAuthOpen(false)} /></Suspense>

  return <div className="app-shell">
    <Sidebar active={active} onNavigate={setActive} open={mobileOpen} onClose={() => setMobileOpen(false)} onCollapse={() => setCollapsed(!collapsed)} collapsed={collapsed} user={user} onSignIn={() => setAuthOpen(true)} onSignOut={handleSignOut} cloudMode={Boolean(supabase)} />
    <main className="main-area">
      <header className="topbar"><button className="icon-button menu-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>MyOrbit</span><i>/</i><strong>{title}</strong></div><div className="topbar-actions"><label className="global-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your orbit" aria-label="Search your orbit" /></label><button className="icon-button notification-button" aria-label="Refresh data" title="Refresh data" onClick={refresh}><RefreshCw size={17} /></button><button className="icon-button theme-toggle" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button><button className="topbar-user" onClick={() => setProfileOpen(true)} aria-label="Edit profile"><span className="avatar">{(user?.user_metadata?.full_name || user?.email || 'M').slice(0, 1).toUpperCase()}</span><ChevronDown size={14} /></button></div></header>
      {notice && <output className="notice-banner"><span>{notice}</span><button onClick={() => setNotice('')}>Dismiss</button></output>}
      <Suspense fallback={<div className="page-loading">Loading your orbit...</div>}>{pageContent}</Suspense>
      <footer className="app-footer"><span>MyOrbit</span><span>Your world. Your progress.</span><span>Made for your everyday</span></footer>
      <Modal open={profileOpen} onClose={() => setProfileOpen(false)} title="Profile settings" fields={profileFields} initial={{ name: user?.user_metadata?.full_name || '' }} onSave={(values) => saveProfile(values, updateProfile)} />
    </main>
  </div>
}