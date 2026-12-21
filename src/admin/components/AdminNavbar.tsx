import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, LogOut, Menu, X } from 'lucide-react'
const trustLogo = '/anbinum-logo.webp'

const adminLinks = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/blood-connect', label: 'Blood Support' },
  { to: '/admin/membership-applications', label: 'Membership Applications' },
  { to: '/admin/activities', label: 'Add an Activity' },
  { to: '/admin/volunteers', label: 'Volunteer Management' },
  { to: '/admin/gallery', label: 'Gallery' }
]

export function AdminNavbar({ onLogout }: { onLogout: () => Promise<void> }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const location = useLocation()
  const navigate = useNavigate()

  async function handleLogout() {
    setLogoutError('')
    try {
      await onLogout()
      navigate('/admin', { replace: true })
    } catch (issue) {
      setLogoutError(issue instanceof TypeError ? 'Could not connect to the logout server. Try again.' : issue instanceof Error ? issue.message : 'Unable to log out. Try again.')
    }
  }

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
        <button className="admin-nav-link admin-nav-logout" type="button" onClick={handleLogout} aria-label="Log out of the admin panel"><LogOut size={15}/>Logout</button>
        {logoutError && <span className="admin-logout-error" role="alert">{logoutError}</span>}
      </nav>
    </div>
  </header>
}
