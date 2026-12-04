import type { ReactNode } from 'react'
import { AdminNavbar } from './AdminNavbar'
import { AdminPushNotifications } from './AdminPushNotifications'
import '../styles/admin.css'

export function AdminLayout({ children, onLogout }: { children: ReactNode; onLogout: () => Promise<void> }) {
  return <div className="admin-page">
    <AdminNavbar onLogout={onLogout}/>
    <main className="admin-main">
      <AdminPushNotifications />
      {children}
    </main>
  </div>
}
