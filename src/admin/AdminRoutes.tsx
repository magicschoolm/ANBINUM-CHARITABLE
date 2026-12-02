import { Navigate, useLocation } from 'react-router-dom'
import { AdminLayout } from './components/AdminLayout'
import { AddActivity } from './pages/AddActivity'
import { AdminDashboard } from './pages/AdminDashboard'
import { MembershipApplications } from './pages/MembershipApplications'
import { AdminVolunteerManagement } from './pages/VolunteerManagement'

export function AdminRoutes() {
  const pathname = useLocation().pathname.replace(/\/+$/, '') || '/admin'
  let page

  switch (pathname) {
    case '/admin': page = <AdminDashboard/>; break
    case '/admin/volunteers': page = <AdminVolunteerManagement/>; break
    case '/admin/activities': page = <AddActivity/>; break
    case '/admin/membership-applications': page = <MembershipApplications/>; break
    default: page = <Navigate to="/admin" replace/>
  }

  return <AdminLayout>{page}</AdminLayout>
}
