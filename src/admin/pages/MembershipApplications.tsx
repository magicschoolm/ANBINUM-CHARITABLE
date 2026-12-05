import { useEffect, useMemo, useState } from 'react'
import { Ban, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Trash2 } from 'lucide-react'
import { useMembers } from '../../context/MemberContext'

type ApplicationFilter = 'Pending Approval' | 'Approved' | 'Rejected' | 'All'

export function MembershipApplications() {
  const pageSize = 10
  const { members, applicationsReady, applicationsError, refreshApplications, updateMember, deleteMember } = useMembers()
  const [filter, setFilter] = useState<ApplicationFilter>('Pending Approval')
  const [feedback, setFeedback] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const applications = useMemo(() => members.filter(member => filter === 'All' || member.status === filter).slice().sort((a, b) => (b.joinedAt || '').localeCompare(a.joinedAt || '')), [members, filter])
  const pageCount = Math.max(1, Math.ceil(applications.length / pageSize))
  const visibleApplications = applications.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => { setCurrentPage(1) }, [filter])
  useEffect(() => { if (currentPage > pageCount) setCurrentPage(pageCount) }, [currentPage, pageCount])

  useEffect(() => { void refreshApplications() }, [])

  const changeApplication = async (id: string, changes: { status?: 'Approved' | 'Pending Approval' | 'Rejected'; publicDisplay?: boolean }, successMessage: string) => {
    if (busyId) return
    setBusyId(id)
    setFeedback('')
    try {
      await updateMember(id, changes)
      setFeedback(successMessage)
    } catch (issue) {
      setFeedback(issue instanceof Error ? issue.message : 'Could not update this application. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  const removeApplication = async (id: string, name: string) => {
    if (busyId || !window.confirm(`Delete the membership application for ${name}? This cannot be undone.`)) return
    setBusyId(id)
    setFeedback('')
    try {
      await deleteMember(id)
      setFeedback('Membership application deleted.')
    } catch (issue) {
      setFeedback(issue instanceof Error ? issue.message : 'Could not delete this application. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  return <section className="admin-memberships" aria-labelledby="admin-memberships-title">
    <div className="admin-page-title-row"><div className="admin-page-heading"><div className="eyebrow"><span/> APPLICATION REVIEW</div><h1 id="admin-memberships-title">Membership Applications</h1><p>Review applications and set each membership status.</p></div></div>
    <div className="admin-summary"><div><strong>{applicationsReady && !applicationsError ? members.length : '—'}</strong><span>Total</span></div><div><strong>{applicationsReady && !applicationsError ? members.filter(member => member.status === 'Pending Approval').length : '—'}</strong><span>Pending</span></div><div><strong>{applicationsReady && !applicationsError ? members.filter(member => member.status === 'Approved').length : '—'}</strong><span>Approved</span></div><div><strong>{applicationsReady && !applicationsError ? members.filter(member => member.status === 'Rejected').length : '—'}</strong><span>Rejected</span></div></div>
    <div className="admin-toolbar"><div className="admin-tabs" role="tablist" aria-label="Filter membership applications">{(['Pending Approval', 'Approved', 'Rejected', 'All'] as const).map(status => <button type="button" key={status} className={filter === status ? 'selected' : ''} aria-selected={filter === status} onClick={() => setFilter(status)}>{status === 'Pending Approval' ? 'Pending' : status}</button>)}</div><span>{applicationsReady && !applicationsError ? `${applications.length} ${applications.length === 1 ? 'application' : 'applications'}` : ' '}</span></div>
    {feedback && <p className="admin-feedback" role="status">{feedback}</p>}
    {!applicationsReady ? <div className="admin-empty"><Clock3 size={24}/><p>Loading membership applications…</p></div> : applicationsError ? <div className="admin-empty" role="alert"><h2>Could not load applications</h2><p>{applicationsError}</p><button className="text-link" type="button" onClick={() => void refreshApplications()}>Try again</button></div> : applications.length ? <><div className="application-list">{visibleApplications.map(member => <article className="application-card" key={member.id}><div className="application-person">{member.photo ? <img className="member-avatar" src={member.photo} alt=""/> : <div className="member-avatar">{member.name.slice(0, 1).toUpperCase()}</div>}<div><h2>{member.name}</h2><p>{member.city} · Age {member.age}</p></div><span className={`status-pill status-${member.status.toLowerCase().replace(/ /g, '-')}`}>{member.status}</span></div><dl className="application-details"><div><dt>Email</dt><dd><a href={`mailto:${member.email}`}>{member.email}</a></dd></div><div><dt>Mobile</dt><dd><a href={`tel:${member.mobile}`}>{member.mobile}</a></dd></div><div><dt>Occupation</dt><dd>{member.occupation || '—'}</dd></div><div><dt>Applied</dt><dd>{member.joinedAt ? new Date(member.joinedAt).toLocaleDateString() : '—'}</dd></div></dl><div className="application-controls"><div className="application-buttons">{(member.status !== 'Approved' || !member.publicDisplay) && <button className="button button-dark" type="button" disabled={busyId === member.id} onClick={() => void changeApplication(member.id, { status: 'Approved', publicDisplay: true }, 'Application approved. This member is now included in the total.') }><Check size={15}/>{member.status === 'Approved' ? 'Include in total' : 'Approve'}</button>}{member.status !== 'Rejected' && <button className="button button-outline reject-button" type="button" disabled={busyId === member.id} onClick={() => void changeApplication(member.id, { status: 'Rejected', publicDisplay: false }, 'Application rejected.')}><Ban size={15}/>Reject</button>}{member.status !== 'Pending Approval' && <button className="text-link" type="button" disabled={busyId === member.id} onClick={() => void changeApplication(member.id, { status: 'Pending Approval', publicDisplay: false }, 'Application returned to pending.')}>Return to pending</button>}<button className="admin-member-delete" type="button" disabled={busyId === member.id} onClick={() => void removeApplication(member.id, member.name)}><Trash2 size={14}/>Delete</button></div></div></article>)}</div><nav className="admin-list-pagination" aria-label="Membership application pages"><span>Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, applications.length)} of {applications.length}</span><div><button type="button" disabled={currentPage === 1} onClick={() => setCurrentPage(page => Math.max(1, page - 1))}><ChevronLeft size={15}/>Previous</button><span>Page {currentPage} of {pageCount}</span><button type="button" disabled={currentPage === pageCount} onClick={() => setCurrentPage(page => Math.min(pageCount, page + 1))}>Next<ChevronRight size={15}/></button></div></nav></> : <div className="admin-empty"><CheckCircle2 size={30}/><h2>No {filter === 'All' ? '' : filter.toLowerCase()} applications</h2><p>Membership applications will appear here when submitted.</p></div>}
  </section>
}
