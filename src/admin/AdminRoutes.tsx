import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AdminLogin } from './components/AdminLogin'
import { AdminLayout } from './components/AdminLayout'
import { AddActivity } from './pages/AddActivity'
import { AdminDashboard } from './pages/AdminDashboard'
import { MembershipApplications } from './pages/MembershipApplications'
import { AdminVolunteerManagement } from './pages/VolunteerManagement'

export function AdminRoutes() {
  const pathname = useLocation().pathname.replace(/\/+$/, '') || '/admin'
  const [authenticated, setAuthenticated] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    let active = true
    fetch('/api/admin/session', { credentials: 'same-origin', cache: 'no-store' })
      .then(async response => {
        const result = await response.json() as { authenticated?: boolean }
        if (active) setAuthenticated(response.ok && result.authenticated === true)
      })
      .catch(() => { if (active) setAuthenticated(false) })
      .finally(() => { if (active) setChecking(false) })
    return () => { active = false }
  }, [])

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => undefined)
    setAuthenticated(false)
  }

  if (checking) return <div className="admin-auth-loading" role="status">Checking admin session…</div>
  if (!authenticated) return <AdminLogin onAuthenticated={() => setAuthenticated(true)}/>

  let page

  switch (pathname) {
    case '/admin': page = <AdminDashboard/>; break
    case '/admin/volunteers': page = <AdminVolunteerManagement/>; break
    case '/admin/activities': page = <AddActivity/>; break
    case '/admin/membership-applications': page = <MembershipApplications/>; break
    default: page = <AdminDashboard/>
  }

  return <AdminLayout onLogout={logout}>{page}</AdminLayout>
}
