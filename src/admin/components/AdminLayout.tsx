import type { ReactNode } from 'react'
import { AdminNavbar } from './AdminNavbar'
import '../styles/admin.css'

export function AdminLayout({ children, onLogout }: { children: ReactNode; onLogout: () => Promise<void> }) {
  return <div className="admin-page">
    <AdminNavbar onLogout={onLogout}/>
    <main className="admin-main">
      <div className="admin-warning" role="note"><p>Membership, activity, and volunteer records are stored in this browser only; no server-backed storage is configured.</p></div>
      {children}
    </main>
  </div>
}
