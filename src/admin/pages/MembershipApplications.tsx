import { useEffect, useMemo, useState } from 'react'
import { Ban, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, CreditCard, Download, Eye, Trash2 } from 'lucide-react'
import { useMembers } from '../../context/MemberContext'
import type { Member } from '../../services/memberService'
import { updateIdCardStatus, type IdCard } from '../../services/idCardService'
import { IdCardPanel } from '../components/IdCardModal'
import { UnifiedIdCardsSection } from '../components/UnifiedIdCardsSection'
import { AdminTrusteeManagement } from './TrusteeManagement'

type ApplicationFilter = 'Pending Approval' | 'Approved' | 'Rejected' | 'All'
type SectionTab = 'applications' | 'cards' | 'trustees'

const escapeHtml = (value: unknown) => String(value ?? '—').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)

function exportApplicationsPdf(filterLabel: string, rows: Member[]) {
  const popup = window.open('', '_blank', 'width=1200,height=800')
  if (!popup) throw new Error('Allow pop-ups for this site to export the PDF.')
  popup.opener = null
  const headings = [
    'S.No.',
    'Application ID',
    'Full Name',
    'Email',
    'Mobile',
    'Age',
    'City',
    'Occupation',
    'Status',
    'Public Display',
    'Applied',
    'Last Updated',
    'ID Number',
    'Category',
    'Card Status',
    'Member Since',
    'Valid Until',
    'Verification URL',
    'Photo URL'
  ]
  const bodyRows = rows.map((member, index) => [
    index + 1,
    member.id,
    member.name,
    member.email,
    member.mobile,
    member.age,
    member.city || '—',
    member.occupation || '—',
    member.status,
    member.publicDisplay ? 'Shown' : 'Hidden',
    member.joinedAt ? new Date(member.joinedAt).toLocaleString() : '—',
    member.updatedAt ? new Date(member.updatedAt).toLocaleString() : '—',
    member.card?.membershipNumber || 'Not issued',
    member.card?.membershipCategory || '—',
    member.card ? member.card.cardStatus.toUpperCase() : '—',
    member.card?.memberSince || '—',
    member.card?.validUntil || '—',
    member.card?.verificationUrl || '—',
    member.photo || 'Not provided'
  ])
  const table = `<table><thead><tr>${headings.map(value => `<th>${escapeHtml(value)}</th>`).join('')}</tr></thead><tbody>${bodyRows.map(row => `<tr>${row.map(value => `<td>${escapeHtml(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Anbinum Trust – Membership Applications</title><style>@page{size:A4 landscape;margin:10mm}body{font:10px Arial,sans-serif;color:#172f52;margin:16px}h1{font:22px Georgia,serif;margin:0 0 6px}p{margin:0 0 14px;color:#526071;font-size:10px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #c8ced3;padding:5px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere;font-size:9px}th{background:#e9edf0;font-size:8px;text-transform:uppercase;letter-spacing:.03em}tr{break-inside:avoid}thead{display:table-header-group}.print{margin:16px 0 0;padding:9px 15px;background:#172f52;color:#fff;border:0;cursor:pointer;font-size:11px;font-weight:bold}@media print{.print{display:none}}</style></head><body><h1>Anbinum Trust – Membership Applications (${escapeHtml(filterLabel)})</h1><p>${rows.length} ${rows.length === 1 ? 'record' : 'records'} · Downloaded ${escapeHtml(new Date().toLocaleString())}</p>${table}<button class="print">Save as PDF / Print</button></body></html>`)
  popup.document.close()
  popup.document.querySelector('.print')?.addEventListener('click', () => popup.print())
}

export function MembershipApplications({ initialSection = 'applications' }: { initialSection?: SectionTab }) {
  const pageSize = 10
  const { members, applicationsReady, applicationsError, refreshApplications, approveMember, issueMemberCard, updateMember, deleteMember } = useMembers()
  const [section, setSection] = useState<SectionTab>(initialSection)
  const [filter, setFilter] = useState<ApplicationFilter>('Pending Approval')
  const [feedback, setFeedback] = useState('')
  const [errorFeedback, setErrorFeedback] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({})
  const [activeCard, setActiveCard] = useState<{ card: IdCard; isNew: boolean } | null>(null)

  const applications = useMemo(() => members.filter(member => filter === 'All' || member.status === filter).slice().sort((a, b) => (b.joinedAt || '').localeCompare(a.joinedAt || '')), [members, filter])
  const pageCount = Math.max(1, Math.ceil(applications.length / pageSize))
  const visibleApplications = applications.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => { setSection(initialSection) }, [initialSection])
  useEffect(() => { setCurrentPage(1) }, [filter])
  useEffect(() => { if (currentPage > pageCount) setCurrentPage(pageCount) }, [currentPage, pageCount])

  useEffect(() => { void refreshApplications() }, [])

  const approveApplication = async (member: Member) => {
    if (busyId) return
    if (!member.name.trim() || !member.email.trim() || !member.mobile.trim() || !Number.isInteger(member.age) || member.age < 1) {
      setErrorFeedback('This application is missing required applicant information and cannot be approved.')
      return
    }
    if (!window.confirm(`Approve membership application for ${member.name}?`)) return
    setBusyId(member.id)
    setFeedback('')
    setErrorFeedback('')
    try {
      const result = await approveMember(member.id)
      setFeedback(`${result.message} Click "Issue ID Card" when ready to generate the member ID card.`)
    } catch (issue) {
      setErrorFeedback(issue instanceof Error ? issue.message : 'Could not approve this application. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  const handleIssueCard = async (member: Member) => {
    if (busyId) return
    if (member.status !== 'Approved') {
      setErrorFeedback('Only approved membership applications can be issued an ID card.')
      return
    }
    if (member.card) {
      setActiveCard({ card: member.card, isNew: false })
      return
    }
    if (!window.confirm(`Issue official ID card for ${member.name}? This will generate a unique ACT member ID and QR verification code.`)) return
    setBusyId(member.id)
    setFeedback('')
    setErrorFeedback('')
    try {
      const result = await issueMemberCard(member.id)
      setActiveCard({ card: result.card, isNew: true })
      setFeedback(result.message)
    } catch (issue) {
      setErrorFeedback(issue instanceof Error ? issue.message : 'Could not issue ID card for this member.')
    } finally {
      setBusyId(null)
    }
  }

  const handleToggleCardStatus = async (card: IdCard) => {
    if (busyId) return
    const nextRevoke = card.cardStatus.toLowerCase() === 'active'
    if (!window.confirm(`Are you sure you want to ${nextRevoke ? 'revoke' : 'reactivate'} ID card ${card.membershipNumber}?`)) return
    setBusyId(card.personId)
    setFeedback('')
    setErrorFeedback('')
    try {
      const result = await updateIdCardStatus(card.id, {
        cardStatus: nextRevoke ? 'revoked' : 'active',
        membershipStatus: nextRevoke ? 'suspended' : 'active'
      })
      setActiveCard({ card: result.card, isNew: false })
      setFeedback(result.message)
      await refreshApplications()
    } catch (issue) {
      setErrorFeedback(issue instanceof Error ? issue.message : 'Could not update ID card status.')
    } finally {
      setBusyId(null)
    }
  }

  const rejectApplication = async (member: Member) => {
    if (busyId) return
    if (!window.confirm(`Reject membership application for ${member.name}? No ID card will be generated.`)) return
    setBusyId(member.id)
    setFeedback('')
    setErrorFeedback('')
    try {
      await updateMember(member.id, { status: 'Rejected', publicDisplay: false })
      if (activeCard?.card.personId === member.id) setActiveCard(null)
      setFeedback('Application rejected.')
    } catch (issue) {
      setErrorFeedback(issue instanceof Error ? issue.message : 'Could not reject this application. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  const changeApplication = async (id: string, changes: { status?: 'Approved' | 'Pending Approval' | 'Rejected'; publicDisplay?: boolean }, successMessage: string) => {
    if (busyId) return
    setBusyId(id)
    setFeedback('')
    setErrorFeedback('')
    try {
      await updateMember(id, changes)
      if (changes.status === 'Pending Approval' && activeCard?.card.personId === id) {
        setActiveCard(null)
      }
      setFeedback(successMessage)
    } catch (issue) {
      setErrorFeedback(issue instanceof Error ? issue.message : 'Could not update this application. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  const removeApplication = async (id: string, name: string) => {
    if (busyId || !window.confirm(`Delete the membership application for ${name}? This cannot be undone.`)) return
    setBusyId(id)
    setFeedback('')
    setErrorFeedback('')
    try {
      await deleteMember(id)
      if (activeCard?.card.personId === id) setActiveCard(null)
      setFeedback('Membership application deleted.')
    } catch (issue) {
      setErrorFeedback(issue instanceof Error ? issue.message : 'Could not delete this application. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  const exportPdf = () => {
    setErrorFeedback('')
    try {
      exportApplicationsPdf(filter === 'Pending Approval' ? 'Pending' : filter, applications)
    } catch (issue) {
      setErrorFeedback(issue instanceof Error ? issue.message : 'Could not export PDF.')
    }
  }

  return <section className="admin-memberships" aria-labelledby="admin-memberships-title">
    <div className="admin-page-title-row">
      <div className="admin-page-heading">
        <div className="eyebrow"><span/> APPLICATION REVIEW</div>
        <h1 id="admin-memberships-title">{section === 'applications' ? 'Membership Applications' : section === 'cards' ? 'Unified ID Cards' : 'Trustees & ID Cards'}</h1>
        <p>{section === 'applications' ? 'Review applications, manage status, and issue member ID cards.' : section === 'cards' ? 'Search, filter, inspect, and manage issued ID cards across Trustees, Members, and Volunteers.' : 'Issue and inspect official ACT ID cards for Trust Board trustees.'}</p>
      </div>
      {section === 'applications' && (
        <div className="admin-data-actions">
          <button type="button" className="button button-outline" disabled={!applicationsReady || applications.length === 0} onClick={exportPdf}><Download size={15}/>Export PDF</button>
        </div>
      )}
    </div>

    <div className="admin-section-switcher" role="tablist" aria-label="Membership and ID card sections">
      <button type="button" role="tab" aria-selected={section === 'applications'} className={section === 'applications' ? 'selected' : ''} onClick={() => setSection('applications')}>Applications</button>
      <button type="button" role="tab" aria-selected={section === 'cards'} className={section === 'cards' ? 'selected' : ''} onClick={() => setSection('cards')}>Issued ID Cards</button>
      <button type="button" role="tab" aria-selected={section === 'trustees'} className={section === 'trustees' ? 'selected' : ''} onClick={() => setSection('trustees')}>Trustees</button>
    </div>

    {section === 'trustees' ? (
      <AdminTrusteeManagement embedded/>
    ) : section === 'cards' ? (
      <UnifiedIdCardsSection mode="cards"/>
    ) : <>
      <div className="admin-summary"><div><strong>{applicationsReady && !applicationsError ? members.length : '—'}</strong><span>Total</span></div><div><strong>{applicationsReady && !applicationsError ? members.filter(member => member.status === 'Pending Approval').length : '—'}</strong><span>Pending</span></div><div><strong>{applicationsReady && !applicationsError ? members.filter(member => member.status === 'Approved').length : '—'}</strong><span>Approved</span></div><div><strong>{applicationsReady && !applicationsError ? members.filter(member => member.status === 'Rejected').length : '—'}</strong><span>Rejected</span></div></div>
      <div className="admin-toolbar"><div className="admin-tabs" role="tablist" aria-label="Filter membership applications">{(['Pending Approval', 'Approved', 'Rejected', 'All'] as const).map(status => <button type="button" key={status} className={filter === status ? 'selected' : ''} aria-selected={filter === status} onClick={() => setFilter(status)}>{status === 'Pending Approval' ? 'Pending' : status}</button>)}</div><span>{applicationsReady && !applicationsError ? `${applications.length} ${applications.length === 1 ? 'application' : 'applications'}` : ' '}</span></div>
      {feedback && <p className="admin-feedback" role="status">{feedback}</p>}
      {errorFeedback && <p className="admin-error-banner" role="alert">{errorFeedback}</p>}
      {activeCard && <IdCardPanel card={activeCard.card} isNew={activeCard.isNew} busy={busyId === activeCard.card.personId} onToggleStatus={handleToggleCardStatus} onClose={() => setActiveCard(null)}/>}
      {!applicationsReady ? <div className="admin-empty"><Clock3 size={24}/><p>Loading membership applications…</p></div> : applicationsError ? <div className="admin-empty" role="alert"><h2>Could not load applications</h2><p>{applicationsError}</p><button className="text-link" type="button" onClick={() => void refreshApplications()}>Try again</button></div> : applications.length ? <><div className="application-list">{visibleApplications.map(member => <article className="application-card" key={member.id}><div className="application-person">{member.photo && !brokenPhotos[member.id] ? <img className="member-avatar" src={member.photo} alt={`${member.name} profile photo`} onError={() => setBrokenPhotos(current => ({ ...current, [member.id]: true }))}/> : <div className="member-avatar">{member.name.slice(0, 1).toUpperCase()}</div>}<div><h2>{member.name}</h2><p>{member.city || '—'} · Age {member.age}</p></div><span className={`status-pill status-${member.status.toLowerCase().replace(/ /g, '-')}`}>{member.status}</span></div><dl className="application-details"><div><dt>Application ID</dt><dd>{member.id}</dd></div><div><dt>Email</dt><dd><a href={`mailto:${member.email}`}>{member.email}</a></dd></div><div><dt>Mobile</dt><dd><a href={`tel:${member.mobile}`}>{member.mobile}</a></dd></div><div><dt>Age</dt><dd>{member.age}</dd></div><div><dt>City</dt><dd>{member.city || '—'}</dd></div><div><dt>Occupation</dt><dd>{member.occupation || '—'}</dd></div><div><dt>Public Display</dt><dd>{member.publicDisplay ? 'Shown' : 'Hidden'}</dd></div><div><dt>Applied</dt><dd>{member.joinedAt ? new Date(member.joinedAt).toLocaleString() : '—'}</dd></div><div><dt>Last Updated</dt><dd>{member.updatedAt ? new Date(member.updatedAt).toLocaleString() : '—'}</dd></div><div><dt>ID Number</dt><dd>{member.card ? <strong>{member.card.membershipNumber}</strong> : 'Not issued'}</dd></div><div><dt>Card Status</dt><dd>{member.card ? member.card.cardStatus.toUpperCase() : '—'}</dd></div><div><dt>Valid Until</dt><dd>{member.card?.validUntil || '—'}</dd></div></dl><div className="application-controls"><div className="application-buttons">{member.status !== 'Approved' && <button className="button button-dark" type="button" disabled={busyId === member.id} onClick={() => void approveApplication(member)}><Check size={15}/>Approve</button>}{member.status === 'Approved' && !member.card && <button className="button button-dark" type="button" disabled={busyId === member.id} onClick={() => void handleIssueCard(member)}><CreditCard size={15}/>Issue ID Card</button>}{member.status === 'Approved' && member.card && <button className="button button-dark" type="button" disabled={busyId === member.id} onClick={() => setActiveCard({ card: member.card!, isNew: false })}><Eye size={15}/>View ID Card</button>}{member.status !== 'Rejected' && <button className="button button-outline reject-button" type="button" disabled={busyId === member.id} onClick={() => void rejectApplication(member)}><Ban size={15}/>Reject</button>}{member.status !== 'Pending Approval' && <button className="text-link" type="button" disabled={busyId === member.id} onClick={() => void changeApplication(member.id, { status: 'Pending Approval', publicDisplay: false }, 'Application returned to pending.')}>Return to pending</button>}<button className="admin-member-delete" type="button" disabled={busyId === member.id} onClick={() => void removeApplication(member.id, member.name)}><Trash2 size={14}/>Delete</button></div></div></article>)}</div><nav className="admin-list-pagination" aria-label="Membership application pages"><span>Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, applications.length)} of {applications.length}</span><div><button type="button" disabled={currentPage === 1} onClick={() => setCurrentPage(page => Math.max(1, page - 1))}><ChevronLeft size={15}/>Previous</button><span>Page {currentPage} of {pageCount}</span><button type="button" disabled={currentPage === pageCount} onClick={() => setCurrentPage(page => Math.min(pageCount, page + 1))}>Next<ChevronRight size={15}/></button></div></nav></> : <div className="admin-empty"><CheckCircle2 size={30}/><h2>No {filter === 'All' ? '' : filter.toLowerCase()} applications</h2><p>Membership applications will appear here when submitted.</p></div>}
    </>}
  </section>
}
