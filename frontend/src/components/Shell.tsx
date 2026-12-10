import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Activity, Bell, ChevronDown, CircleHelp, ClipboardList, FileText, HeartPulse, LayoutDashboard, LogOut, Menu, MessageCircle, Settings, ShieldCheck, UserRound, Users } from 'lucide-react'
import type { User } from '../types'
import { tokenStore } from '../services/api'

const links = {
  patient: [
    { to: '/patient/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/patient/records', label: 'Medical records', icon: FileText },
    { to: '/patient/upload', label: 'Upload a report', icon: ClipboardList },
    { to: '/patient/assistant', label: 'Report assistant', icon: MessageCircle },
    { to: '/patient/comparison', label: 'Compare reports', icon: Activity },
    { to: '/patient/access', label: 'Doctor access', icon: ShieldCheck },
    { to: '/patient/profile', label: 'My profile', icon: UserRound },
  ],
  doctor: [
    { to: '/doctor/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/doctor/patients', label: 'My patients', icon: Users },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/users', label: 'User management', icon: Users },
    { to: '/admin/activity', label: 'Activity log', icon: Activity },
  ],
}

export function AppShell({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const navigate = useNavigate()
  const roleLinks = links[user.role]
  return <div className="app-shell">
    {mobileOpen && <button className="mobile-scrim" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <NavLink to="/" className="brand sidebar-brand" onClick={() => setMobileOpen(false)}><span className="brand-mark"><HeartPulse size={19} strokeWidth={2.3} /></span><span>carefolio<span className="brand-period">.</span></span></NavLink>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">{roleLinks.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={() => setMobileOpen(false)} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}><Icon size={17} /><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="demo-label"><span className="demo-pulse" />Connected workspace</div><div className="sidebar-help"><CircleHelp size={17} /><span>Carefolio</span></div></div>
    </aside>
    <main className="app-main">
      <header className="topbar"><button className="icon-button mobile-menu-btn" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{user.role.charAt(0).toUpperCase() + user.role.slice(1)}</strong></div><div className="topbar-actions"><span className="prototype-pill">Connected</span><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /></button><div className="profile-menu-wrap"><button className="profile-trigger" onClick={() => setProfileOpen(!profileOpen)} aria-expanded={profileOpen}><span className={`avatar avatar-${user.role}`}>{user.name.split(' ').map(part => part[0]).slice(0, 2).join('')}</span><span className="profile-label"><strong>{user.name}</strong><small>{user.role} account</small></span><ChevronDown size={14} /></button>{profileOpen && <div className="profile-menu"><button onClick={() => { navigate(user.role === 'patient' ? '/patient/profile' : `/${user.role}/dashboard`); setProfileOpen(false) }}><Settings size={15} />Account settings</button><button onClick={() => { tokenStore.clear(); onSignOut() }}><LogOut size={15} />Sign out</button></div>}</div></div></header>
      <div className="page-content"><Outlet /></div>
      <footer className="app-footer">Carefolio <span>•</span> Health records, in context <a href="/#privacy">Privacy & consent</a></footer>
    </main>
  </div>
}
