import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowUpRight, LogOut, Menu, X } from 'lucide-react'
import trustLogo from '../../assets/logo/anbinum_logo.jpeg'

const adminLinks = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/volunteers', label: 'Volunteer Management' },
  { to: '/admin/activities', label: 'Add an Activity' },
  { to: '/admin/membership-applications', label: 'Membership Applications' }
]

export function AdminNavbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => setMenuOpen(false), [location.pathname])

  return <header className="admin-navbar">
    <div className="admin-navbar-bar">
      <Link className="admin-brand" to="/admin" aria-label="Anbinum admin dashboard">
        <img src={trustLogo} alt=""/>
        <span><strong>Anbinum Trust</strong><small>ADMIN PANEL</small></span>
      </Link>
      <button className="admin-menu-toggle" type="button" onClick={() => setMenuOpen(open => !open)} aria-expanded={menuOpen} aria-label={menuOpen ? 'Close admin navigation' : 'Open admin navigation'}>
        {menuOpen ? <X size={20}/> : <Menu size={20}/>}
      </button>
      <nav className={`admin-nav-links ${menuOpen ? 'is-open' : ''}`} aria-label="Admin navigation">
        {adminLinks.map(({ to, label, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}>{label}</NavLink>)}
        <span className="admin-nav-divider" aria-hidden="true"/>
        <Link className="admin-nav-link admin-nav-exit" to="/"><ArrowUpRight size={15}/>Back to Website</Link>
        <Link className="admin-nav-link admin-nav-logout" to="/" aria-label="Log out and return to the public website"><LogOut size={15}/>Logout</Link>
      </nav>
    </div>
  </header>
}
