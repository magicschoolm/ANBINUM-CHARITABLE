import type { ReactNode } from 'react'
import { AdminNavbar } from './AdminNavbar'
import '../styles/admin.css'

export function AdminLayout({ children, onLogout }: { children: ReactNode; onLogout: () => Promise<void> }) {
  return <div className="admin-page">
    <AdminNavbar onLogout={onLogout}/>
    <main className="admin-main">
      <div className="admin-warning" role="note"><p>Membership, volunteer, and activity content are managed through the trust API. Other browser-only data has not been migrated.</p></div>
      {children}
    </main>
  </div>
}
