import { ChevronLeft, LogIn, LogOut, X } from 'lucide-react'
import { sections } from '../data/sections.js'

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true"><i /><b /></span>
}

export default function Sidebar({ active, onNavigate, open, onClose, onCollapse, collapsed, user, onSignIn, onSignOut, cloudMode }) {
  const groups = [...new Set(sections.map((section) => section.group))]
  return <>
    <button className={`mobile-scrim ${open ? 'visible' : ''}`} onClick={onClose} aria-label="Close navigation" />
    <aside className={`sidebar ${open ? 'mobile-open' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <div className="brand-row">
        <BrandMark />
        {!collapsed && <div className="brand-copy"><strong>MyOrbit</strong><span>Your world. Your progress.</span></div>}
        <button className="icon-button mobile-close" onClick={onClose} aria-label="Close navigation"><X size={18} /></button>
        <button className="icon-button collapse-button" onClick={onCollapse} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}><ChevronLeft size={17} /></button>
      </div>
      <nav className="nav-groups" aria-label="Main navigation">
        {groups.map((group) => <div className="nav-group" key={group}>
          {!collapsed && <span className="nav-label">{group}</span>}
          {sections.filter((section) => section.group === group).map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${active === id ? 'active' : ''}`} onClick={() => { onNavigate(id); onClose() }} title={collapsed ? label : undefined}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{active === id && <i className="nav-indicator" />}
            </button>
          ))}
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sync-status"><span className={`sync-dot ${cloudMode ? 'cloud' : ''}`} />{!collapsed && <span>{cloudMode ? 'Synced with your account' : 'Saved on this device'}</span>}</div>
        <div className="profile-row">
          <div className="avatar">{(user?.user_metadata?.full_name || user?.email || 'M').slice(0, 1).toUpperCase()}</div>
          {!collapsed && <div className="profile-copy"><strong>{user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'My account'}</strong><span>{cloudMode ? user?.email : 'Personal workspace'}</span></div>}
          {cloudMode
            ? <button className="icon-button signout-button" onClick={onSignOut} title="Log out" aria-label="Log out"><LogOut size={16} /><span className="signout-label">Log out</span></button>
            : <button className="icon-button signout-button" onClick={onSignIn} title="Log in" aria-label="Log in"><LogIn size={16} /><span className="signout-label">Log in</span></button>}
        </div>
      </div>
    </aside>
  </>
}