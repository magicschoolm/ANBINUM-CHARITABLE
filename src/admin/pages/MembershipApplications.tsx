import { useMemo, useState, type ChangeEvent } from 'react'
import { Ban, Check, CheckCircle2, Download, Upload } from 'lucide-react'
import { useMembers } from '../../context/MemberContext'
import { exportMembers } from '../../services/memberService'

type ApplicationFilter = 'Pending Approval' | 'Approved' | 'Rejected' | 'All'

export function MembershipApplications() {
  const { members, updateMember, importMembers } = useMembers()
  const [filter, setFilter] = useState<ApplicationFilter>('Pending Approval')
  const [feedback, setFeedback] = useState('')
  const applications = useMemo(() => members.filter(member => filter === 'All' || member.status === filter).slice().sort((a, b) => (b.joinedAt || '').localeCompare(a.joinedAt || '')), [members, filter])

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(exportMembers(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'anbinum-members.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  const uploadJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    try {
      importMembers(JSON.parse(await file.text()))
      setFeedback('Member data imported.')
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Could not import this JSON file.')
    }
    event.currentTarget.value = ''
  }

  return <section className="admin-memberships" aria-labelledby="admin-memberships-title">
    <div className="admin-page-title-row"><div className="admin-page-heading"><div className="eyebrow"><span/> APPLICATION REVIEW</div><h1 id="admin-memberships-title">Membership Applications</h1><p>Review applications, record decisions, and manage public display consent.</p></div><div className="admin-data-actions"><button className="button button-outline" type="button" onClick={downloadJson}><Download size={15}/>Export JSON</button><label className="button button-outline admin-upload"><Upload size={15}/>Import JSON<input type="file" accept="application/json,.json" onChange={uploadJson}/></label></div></div>
    <div className="admin-summary"><div><strong>{members.length}</strong><span>Total</span></div><div><strong>{members.filter(member => member.status === 'Pending Approval').length}</strong><span>Pending</span></div><div><strong>{members.filter(member => member.status === 'Approved').length}</strong><span>Approved</span></div><div><strong>{members.filter(member => member.status === 'Rejected').length}</strong><span>Rejected</span></div></div>
    <div className="admin-toolbar"><div className="admin-tabs" role="tablist" aria-label="Filter membership applications">{(['Pending Approval', 'Approved', 'Rejected', 'All'] as const).map(status => <button type="button" key={status} className={filter === status ? 'selected' : ''} aria-selected={filter === status} onClick={() => setFilter(status)}>{status === 'Pending Approval' ? 'Pending' : status}</button>)}</div><span>{applications.length} {applications.length === 1 ? 'application' : 'applications'}</span></div>
    {feedback && <p className="admin-feedback" role="status">{feedback}</p>}
    {applications.length ? <div className="application-list">{applications.map(member => <article className="application-card" key={member.id}><div className="application-person"><div className="member-avatar">{member.name.slice(0, 1).toUpperCase()}</div><div><h2>{member.name}</h2><p>{member.city} · Age {member.age}</p></div><span className={`status-pill status-${member.status.toLowerCase().replace(/ /g, '-')}`}>{member.status}</span></div><dl className="application-details"><div><dt>Email</dt><dd><a href={`mailto:${member.email}`}>{member.email}</a></dd></div><div><dt>Mobile</dt><dd><a href={`tel:${member.mobile}`}>{member.mobile}</a></dd></div><div><dt>Applied</dt><dd>{member.joinedAt ? new Date(member.joinedAt).toLocaleDateString() : '—'}</dd></div><div><dt>Public display consent</dt><dd>{member.publicDisplay ? 'Consented' : 'Not given'}</dd></div></dl><div className="application-controls"><label className="consent-control"><input type="checkbox" checked={member.publicDisplay} onChange={event => updateMember(member.id, { publicDisplay: event.target.checked })}/> Allow name, city, and profile photo to appear on the public members page</label><div className="application-buttons">{member.status !== 'Approved' && <button className="button button-dark" type="button" onClick={() => updateMember(member.id, { status: 'Approved' })}><Check size={15}/>Approve</button>}{member.status !== 'Rejected' && <button className="button button-outline reject-button" type="button" onClick={() => updateMember(member.id, { status: 'Rejected', publicDisplay: false })}><Ban size={15}/>Reject</button>}{member.status !== 'Pending Approval' && <button className="text-link" type="button" onClick={() => updateMember(member.id, { status: 'Pending Approval' })}>Return to pending</button>}</div></div></article>)}</div> : <div className="admin-empty"><CheckCircle2 size={30}/><h2>No {filter === 'All' ? '' : filter.toLowerCase()} applications</h2><p>Membership applications will appear here when submitted.</p></div>}
  </section>
}
