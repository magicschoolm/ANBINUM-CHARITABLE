import { useEffect } from 'react'
import { Activity, ArrowUpRight, ClipboardList, CreditCard, ShieldCheck, UsersRound, UserRoundCheck, HeartPulse } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useActivities } from '../../context/ActivityContext'
import { useMembers } from '../../context/MemberContext'
import { useVolunteers } from '../../context/VolunteerContext'

const managementLinks = [
  { to: '/admin/volunteers', title: 'Volunteer Management', description: 'Search registrations, review details, update status, and issue volunteer ID cards.', icon: UsersRound },
  { to: '/admin/activities', title: 'Add an Activity', description: 'Create, update, and remove activity stories shown on the website.', icon: Activity },
  { to: '/admin/membership-applications', title: 'Membership Applications', description: 'Review membership applications, approve members, and issue member ID cards.', icon: ClipboardList },
  { to: '/admin/trustees', title: 'Trustee Management', description: 'View board trustee positions, edit details, and issue ACT trustee ID cards.', icon: ShieldCheck },
  { to: '/admin/membership-cards', title: 'Unified ID Cards', description: 'Search, filter, inspect, and revoke issued Trustee, Member, and Volunteer cards.', icon: CreditCard },
  { to: '/admin/blood-connect', title: 'Blood Connect', description: 'Review donor registrations and blood requests. Donor entries may only be deleted.', icon: HeartPulse }
]

export function AdminDashboard() {
  const { volunteers, ready: volunteersReady, error: volunteerError, refreshVolunteers } = useVolunteers()
  const { members, applicationsReady, refreshApplications } = useMembers()
  const { activities, ready: activitiesReady, error: activitiesError } = useActivities()

  useEffect(() => { void refreshVolunteers() }, [])
  useEffect(() => { void refreshApplications() }, [])

  return <section className="admin-dashboard" aria-labelledby="admin-dashboard-title">
    <div className="admin-page-heading"><div className="eyebrow"><span/> ADMINISTRATION</div><h1 id="admin-dashboard-title">Dashboard</h1><p>Manage Anbinum Trust website registrations and activity content.</p></div>
    <div className="admin-dashboard-stats">
      <article><span><UsersRound size={18}/></span><strong>{volunteersReady && !volunteerError ? volunteers.length : '—'}</strong><small>Volunteers</small></article>
      <article><span><UserRoundCheck size={18}/></span><strong>{applicationsReady ? members.filter(member => member.status === 'Pending Approval').length : '—'}</strong><small>Pending memberships</small></article>
      <article><span><Activity size={18}/></span><strong>{activitiesReady && !activitiesError ? activities.length : '—'}</strong><small>Activities</small></article>
    </div>
    <div className="admin-dashboard-grid">{managementLinks.map(({ to, title, description, icon: Icon }) => <Link className="admin-dashboard-card" key={to} to={to}><span className="admin-dashboard-icon"><Icon size={20}/></span><h2>{title}</h2><p>{description}</p><span className="admin-dashboard-link">Open section <ArrowUpRight size={15}/></span></Link>)}</div>
  </section>
}
