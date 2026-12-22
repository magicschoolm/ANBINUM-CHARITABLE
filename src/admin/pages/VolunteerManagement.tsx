import { useEffect, useMemo, useState } from 'react'
import { Ban, Check, ChevronLeft, ChevronRight, Clock3, CreditCard, Eye, FileDown, Search, Trash2, X } from 'lucide-react'
import { useVolunteers } from '../../context/VolunteerContext'
import type { VolunteerStatus } from '../../services/volunteerService'
import { updateIdCardStatus, type IdCard } from '../../services/idCardService'
import { IdCardPanel } from '../components/IdCardModal'

function formatRegistrationDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
}

function StatusBadge({ status }: { status: VolunteerStatus }) {
  return <span className={`admin-volunteer-status status-${status.toLowerCase()}`}>{status}</span>
}

export function AdminVolunteerManagement() {
  const pageSize = 10
  const { volunteers, ready, error, refreshVolunteers, updateVolunteer, issueVolunteerCard, deleteVolunteer } = useVolunteers()
  const [search, setSearch] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeCard, setActiveCard] = useState<{ card: IdCard; isNew: boolean } | null>(null)
  const [feedback, setFeedback] = useState('')
  const [modalError, setModalError] = useState('')
  const [busy, setBusy] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => { void refreshVolunteers() }, [])

  const cities = useMemo(() => [...new Set(volunteers.map(volunteer => volunteer.city).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [volunteers])
  const availabilities = useMemo(() => [...new Set(volunteers.flatMap(volunteer => volunteer.availability).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [volunteers])
  const matchingVolunteers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return volunteers.filter(volunteer => {
      const matchesSearch = !normalizedSearch || [volunteer.fullName, volunteer.city, volunteer.email, volunteer.mobile, volunteer.card?.membershipNumber || ''].some(value => value.toLowerCase().includes(normalizedSearch))
      const matchesCity = !cityFilter || volunteer.city === cityFilter
      const matchesAvailability = !availabilityFilter || volunteer.availability.includes(availabilityFilter)
      return matchesSearch && matchesCity && matchesAvailability
    })
  }, [volunteers, search, cityFilter, availabilityFilter])
  const pageCount = Math.max(1, Math.ceil(matchingVolunteers.length / pageSize))
  const visibleVolunteers = matchingVolunteers.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => {
    if (currentPage > pageCount) setCurrentPage(pageCount)
  }, [currentPage, pageCount])
  const selectedVolunteer = volunteers.find(volunteer => volunteer.id === selectedId) || null

  const changeVolunteerStatus = async (status: VolunteerStatus) => {
    if (!selectedVolunteer || busy) return
    if (status === 'Approved' && !window.confirm(`Approve volunteer registration for ${selectedVolunteer.fullName}?`)) return
    if (status === 'Rejected' && !window.confirm(`Reject volunteer registration for ${selectedVolunteer.fullName}? No ID card will be issued.`)) return
    setBusy(true)
    setFeedback('')
    setModalError('')
    try {
      await updateVolunteer(selectedVolunteer.id, { status })
      if (status !== 'Approved' && activeCard?.card.personId === selectedVolunteer.id) {
        setActiveCard(null)
      }
      setFeedback(status === 'Approved'
        ? `${selectedVolunteer.fullName} approved. Click "Issue ID Card" when ready to generate a volunteer ID card.`
        : `${selectedVolunteer.fullName} marked as ${status}.`)
    } catch (issue) {
      setModalError(issue instanceof Error ? issue.message : 'Could not update volunteer status.')
    } finally {
      setBusy(false)
    }
  }

  const handleIssueVolunteerCard = async () => {
    if (!selectedVolunteer || busy) return
    if (selectedVolunteer.status !== 'Approved') {
      setModalError('Only approved volunteers can be issued an ID card.')
      return
    }
    if (selectedVolunteer.card) {
      setActiveCard({ card: selectedVolunteer.card, isNew: false })
      setSelectedId(null)
      return
    }
    if (!window.confirm(`Issue official ID card for Volunteer ${selectedVolunteer.fullName}? This will generate an ACT volunteer ID and QR verification code.`)) return
    setBusy(true)
    setFeedback('')
    setModalError('')
    try {
      const result = await issueVolunteerCard(selectedVolunteer.id)
      setActiveCard({ card: result.card, isNew: true })
      setFeedback(result.message)
      setSelectedId(null)
    } catch (issue) {
      setModalError(issue instanceof Error ? issue.message : 'Could not issue volunteer ID card.')
    } finally {
      setBusy(false)
    }
  }

  const handleToggleCardStatus = async (card: IdCard) => {
    if (busy) return
    const nextRevoke = card.cardStatus.toLowerCase() === 'active'
    if (!window.confirm(`Are you sure you want to ${nextRevoke ? 'revoke' : 'reactivate'} ID card ${card.membershipNumber}?`)) return
    setBusy(true)
    setFeedback('')
    setModalError('')
    try {
      const result = await updateIdCardStatus(card.id, {
        cardStatus: nextRevoke ? 'revoked' : 'active',
        membershipStatus: nextRevoke ? 'suspended' : 'active'
      })
      setActiveCard({ card: result.card, isNew: false })
      setFeedback(result.message)
      await refreshVolunteers()
    } catch (issue) {
      setFeedback(issue instanceof Error ? issue.message : 'Could not update volunteer ID card status.')
    } finally {
      setBusy(false)
    }
  }

  const removeVolunteer = async () => {
    if (!selectedVolunteer || busy) return
    if (!window.confirm(`Delete the volunteer registration for ${selectedVolunteer.fullName}? This cannot be undone.`)) return
    setBusy(true)
    setFeedback('')
    setModalError('')
    try {
      await deleteVolunteer(selectedVolunteer.id)
      if (activeCard?.card.personId === selectedVolunteer.id) setActiveCard(null)
      setSelectedId(null)
      setFeedback('Volunteer registration deleted.')
    } catch (issue) {
      setModalError(issue instanceof Error ? issue.message : 'Could not delete this volunteer record.')
    } finally {
      setBusy(false)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setCityFilter('')
    setAvailabilityFilter('')
    setCurrentPage(1)
  }

  const exportPdf = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      setFeedback('Allow pop-ups to create the PDF. Then choose “Save as PDF” in the print dialog.')
      return
    }
    printWindow.onload = () => {
      printWindow.focus()
      printWindow.print()
    }

    const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character] || character)
    const rows = matchingVolunteers.map((volunteer, index) => `<tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(volunteer.fullName)}</td>
      <td>${escapeHtml(volunteer.email)}</td>
      <td>${escapeHtml(volunteer.mobile || '—')}</td>
      <td>${escapeHtml(volunteer.city)}</td>
      <td>${escapeHtml(volunteer.occupation || '—')}</td>
      <td>${escapeHtml(volunteer.availability.join(', ') || '—')}</td>
      <td>${escapeHtml(volunteer.status)}</td>
      <td>${escapeHtml(volunteer.card?.membershipNumber || '—')}</td>
      <td>${escapeHtml(formatRegistrationDate(volunteer.registeredAt))}</td>
    </tr>`).join('')

    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Anbinum Trust - Volunteer Registrations</title><link rel="stylesheet" href="/volunteer-print.css"></head><body><h1>Anbinum Trust - Volunteer Registrations</h1>
      <p>Anbinum Charitable Trust · ${matchingVolunteers.length} ${matchingVolunteers.length === 1 ? 'record' : 'records'} · Generated ${escapeHtml(new Date().toLocaleString())}</p>
      <table><thead><tr><th>S.No.</th><th>Full Name</th><th>Email</th><th>Mobile</th><th>City</th><th>Occupation</th><th>Availability</th><th>Status</th><th>ID Number</th><th>Registration Date</th></tr></thead><tbody>${rows}</tbody></table>
      </body></html>`)
    printWindow.document.close()
  }

  return <section className="admin-volunteers" aria-labelledby="admin-volunteers-title">
    <div className="admin-section-heading admin-volunteers-heading">
      <div>
        <div className="eyebrow"><span/> VOLUNTEER REGISTRATIONS</div>
        <h2 id="admin-volunteers-title">Volunteer Management</h2>
        <p>Review registrations, manage approval status, and issue volunteer ID cards.</p>
      </div>
      <div className="admin-volunteer-heading-actions"><button className="button button-outline" type="button" onClick={exportPdf}><FileDown size={14}/>Export PDF</button><div className="admin-volunteer-total"><strong>{volunteers.length}</strong><span>Total volunteers</span></div></div>
    </div>

    <div className="admin-volunteer-filters">
      <label className="admin-volunteer-search"><span className="sr-only">Search volunteers</span><Search size={16}/><input value={search} onChange={event => { setSearch(event.target.value); setCurrentPage(1) }} placeholder="Search name, city, email, mobile or ID number"/></label>
      <label><span className="sr-only">Filter by city</span><select value={cityFilter} onChange={event => { setCityFilter(event.target.value); setCurrentPage(1) }}><option value="">All cities</option>{cities.map(city => <option key={city} value={city}>{city}</option>)}</select></label>
      <label><span className="sr-only">Filter by availability</span><select value={availabilityFilter} onChange={event => { setAvailabilityFilter(event.target.value); setCurrentPage(1) }}><option value="">All availability</option>{availabilities.map(availability => <option key={availability} value={availability}>{availability}</option>)}</select></label>
      <button className="button button-outline admin-volunteer-clear" type="button" onClick={clearFilters}>Clear filters</button>
    </div>

    <div className="admin-volunteer-result-row"><span>{matchingVolunteers.length} matching {matchingVolunteers.length === 1 ? 'volunteer' : 'volunteers'}</span>{feedback && <span role="status">{feedback}</span>}</div>

    {activeCard && <IdCardPanel card={activeCard.card} isNew={activeCard.isNew} busy={busy} onToggleStatus={handleToggleCardStatus} onClose={() => setActiveCard(null)}/>}

    {!ready ? <div className="admin-volunteer-empty"><Clock3 size={22}/><p>Loading volunteer records…</p></div> : error ? <div className="admin-volunteer-empty" role="alert"><p>{error}</p><button className="text-link" type="button" onClick={() => void refreshVolunteers()}>Try again</button></div> : matchingVolunteers.length ? <><div className="admin-volunteer-table-wrap"><table className="admin-volunteer-table"><thead><tr><th>S.No.</th><th>Full Name</th><th>Email</th><th>Mobile Number</th><th>City</th><th>Occupation</th><th>Availability</th><th>Status</th><th>ID Card</th><th>Registration Date</th><th>View Details</th></tr></thead><tbody>{visibleVolunteers.map((volunteer, index) => <tr key={volunteer.id}><td>{(currentPage - 1) * pageSize + index + 1}</td><td>{volunteer.fullName}</td><td><a href={`mailto:${volunteer.email}`}>{volunteer.email}</a></td><td><a href={`tel:${volunteer.mobile}`}>{volunteer.mobile}</a></td><td>{volunteer.city}</td><td>{volunteer.occupation || '—'}</td><td>{volunteer.availability.join(', ') || '—'}</td><td><StatusBadge status={volunteer.status}/></td><td>{volunteer.card ? <strong>{volunteer.card.membershipNumber}</strong> : '—'}</td><td>{formatRegistrationDate(volunteer.registeredAt)}</td><td><button className="admin-volunteer-view" type="button" onClick={() => { setModalError(''); setSelectedId(volunteer.id) }}><Eye size={14}/>View Details</button></td></tr>)}</tbody></table></div><nav className="admin-volunteer-pagination" aria-label="Volunteer records pages"><span>Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, matchingVolunteers.length)} of {matchingVolunteers.length}</span><div><button type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setCurrentPage(page => Math.max(1, page - 1))}><ChevronLeft size={15}/>Previous</button><span>Page {currentPage} of {pageCount}</span><button type="button" aria-label="Next page" disabled={currentPage === pageCount} onClick={() => setCurrentPage(page => Math.min(pageCount, page + 1))}>Next<ChevronRight size={15}/></button></div></nav></> : <div className="admin-volunteer-empty"><Search size={22}/><p>{volunteers.length ? 'No volunteers match these filters.' : 'No volunteer registrations yet.'}</p>{volunteers.length > 0 && <button className="text-link" type="button" onClick={clearFilters}>Clear filters</button>}</div>}

    {selectedVolunteer && <div className="admin-volunteer-modal-backdrop"><section className="admin-volunteer-modal" role="dialog" aria-modal="true" aria-labelledby="volunteer-detail-title"><button className="admin-volunteer-close" type="button" aria-label="Close volunteer details" onClick={() => setSelectedId(null)}><X size={19}/></button><div className="eyebrow"><span/> VOLUNTEER REGISTRATION</div><h3 id="volunteer-detail-title">{selectedVolunteer.fullName}</h3><div className="admin-volunteer-modal-status"><span>{selectedVolunteer.id}</span><StatusBadge status={selectedVolunteer.status}/></div><dl className="admin-volunteer-details"><div><dt>Email</dt><dd><a href={`mailto:${selectedVolunteer.email}`}>{selectedVolunteer.email}</a></dd></div><div><dt>Mobile number</dt><dd>{selectedVolunteer.mobile ? <a href={`tel:${selectedVolunteer.mobile}`}>{selectedVolunteer.mobile}</a> : '—'}</dd></div><div><dt>City</dt><dd>{selectedVolunteer.city}</dd></div><div><dt>Occupation</dt><dd>{selectedVolunteer.occupation || '—'}</dd></div><div><dt>Availability</dt><dd>{selectedVolunteer.availability.join(', ') || '—'}</dd></div><div><dt>Preferred volunteering activities</dt><dd>{selectedVolunteer.preferredActivities || '—'}</dd></div><div><dt>Registration date</dt><dd>{formatRegistrationDate(selectedVolunteer.registeredAt)}</dd></div><div><dt>ID Number</dt><dd>{selectedVolunteer.card ? <strong>{selectedVolunteer.card.membershipNumber}</strong> : 'Not issued'}</dd></div><div className="admin-volunteer-detail-message"><dt>Additional information</dt><dd>{selectedVolunteer.message || 'No additional information provided.'}</dd></div></dl>{modalError && <p className="admin-error-banner" role="alert">{modalError}</p>}<div className="admin-volunteer-modal-actions"><span>Review &amp; Card</span>{selectedVolunteer.status !== 'Approved' && <button className="button button-dark" type="button" disabled={busy} onClick={() => void changeVolunteerStatus('Approved')}><Check size={14}/>Approve</button>}{selectedVolunteer.status === 'Approved' && !selectedVolunteer.card && <button className="button button-dark" type="button" disabled={busy} onClick={() => void handleIssueVolunteerCard()}><CreditCard size={14}/>Issue ID Card</button>}{selectedVolunteer.status === 'Approved' && selectedVolunteer.card && <button className="button button-dark" type="button" disabled={busy} onClick={() => { setActiveCard({ card: selectedVolunteer.card!, isNew: false }); setSelectedId(null) }}><Eye size={14}/>View ID Card</button>}{selectedVolunteer.status !== 'Rejected' && <button className="button button-outline reject-button" type="button" disabled={busy} onClick={() => void changeVolunteerStatus('Rejected')}><Ban size={14}/>Reject</button>}{selectedVolunteer.status !== 'Pending' && <button className="button button-outline" type="button" disabled={busy} onClick={() => void changeVolunteerStatus('Pending')}>Pending</button>}<button className="admin-volunteer-delete" type="button" disabled={busy} onClick={() => void removeVolunteer()}><Trash2 size={14}/>Delete</button></div></section></div>}
  </section>
}

