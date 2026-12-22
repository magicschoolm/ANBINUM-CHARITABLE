import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AdminLogin } from './components/AdminLogin'
import { AdminLayout } from './components/AdminLayout'
import { AddActivity } from './pages/AddActivity'
import { AdminGallery } from './pages/AdminGallery'
import { AdminDashboard } from './pages/AdminDashboard'
import { MembershipApplications } from './pages/MembershipApplications'
import { AdminTrusteeManagement } from './pages/TrusteeManagement'
import { AdminVolunteerManagement } from './pages/VolunteerManagement'
import { BloodConnect } from './pages/BloodConnect'
import { API_BASE_URL } from '../services/api'

export function AdminRoutes() {
  const pathname = useLocation().pathname.replace(/\/+$/, '') || '/admin'
  const [authState, setAuthState] = useState<'checking' | 'authenticated' | 'unauthenticated' | 'error'>('checking')
  const [authError, setAuthError] = useState('')

  async function verifySession() {
    setAuthState('checking')
    setAuthError('')
    try {
      const response = await fetch(`${API_BASE_URL}/admin/me`, {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      })
      if (response.status === 401 || response.status === 403) {
        setAuthState('unauthenticated')
        return
      }
      if (!response.ok) throw new Error('The server could not verify your admin session. Please try again.')
      const result = await response.json().catch(() => null) as { success?: boolean } | null
      if (result?.success === false) {
        setAuthState('unauthenticated')
        return
      }
      setAuthState('authenticated')
    } catch (issue) {
      setAuthError(issue instanceof TypeError ? 'Could not connect to the session server. Check your connection and try again.' : issue instanceof Error ? issue.message : 'Unable to verify your admin session.')
      setAuthState('error')
    }
  }

  useEffect(() => { void verifySession() }, [])

  if (authState === 'checking') return <div className="admin-auth-loading" role="status">Checking admin session…</div>
  if (authState === 'error') return <main className="admin-auth-error-page"><section role="alert"><h1>Session check failed</h1><p>{authError}</p><button type="button" onClick={() => void verifySession()}>Try again</button></section></main>
  if (authState === 'unauthenticated') return <AdminLogin onAuthenticated={() => setAuthState('authenticated')}/>

  let page

  switch (pathname) {
    case '/admin': page = <AdminDashboard/>; break
    case '/admin/volunteers': page = <AdminVolunteerManagement/>; break
    case '/admin/activities': page = <AddActivity/>; break
    case '/admin/gallery': page = <AdminGallery/>; break
    case '/admin/membership-applications': page = <MembershipApplications initialSection="applications"/>; break
    case '/admin/trustees': page = <AdminTrusteeManagement/>; break
    case '/admin/id-cards':
    case '/admin/membership-cards': page = <MembershipApplications initialSection="cards"/>; break
    case '/admin/blood-connect': page = <BloodConnect/>; break
    default: page = <AdminDashboard/>
  }

  return <AdminLayout onLogout={async () => {
    const response = await fetch(`${API_BASE_URL}/admin/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' }
    })
    if (response.status === 401 || response.status === 403) {
      setAuthState('unauthenticated')
      return
    }
    if (!response.ok) throw new Error('The server could not log you out. Please try again.')
    const result = await response.json().catch(() => null) as { success?: boolean } | null
    if (result?.success === false) throw new Error('The server could not log you out. Please try again.')
    setAuthState('unauthenticated')
  }}>{page}</AdminLayout>
}
