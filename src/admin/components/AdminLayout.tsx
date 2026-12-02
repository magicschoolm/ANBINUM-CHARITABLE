import type { ReactNode } from 'react'
import { ShieldCheck } from 'lucide-react'
import { AdminNavbar } from './AdminNavbar'
import '../styles/admin.css'

export function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="admin-page">
    <AdminNavbar/>
    <main className="admin-main">
      <div className="admin-warning" role="note"><ShieldCheck size={18}/><p>This admin panel has no sign-in. Membership, activity, and volunteer records are stored in this browser only; no server-backed storage is configured.</p></div>
      {children}
    </main>
  </div>
}
