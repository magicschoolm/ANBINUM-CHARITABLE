import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Clock3, Eye, FileDown, Search, Trash2, X } from 'lucide-react'
import { useVolunteers } from '../../context/VolunteerContext'
import type { VolunteerStatus } from '../../services/volunteerService'

function formatRegistrationDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
}

function StatusBadge({ status }: { status: VolunteerStatus }) {
  return <span className={`admin-volunteer-status status-${status.toLowerCase()}`}>{status}</span>
}

export function AdminVolunteerManagement() {
  const pageSize = 10
  const { volunteers, ready, error, refreshVolunteers, deleteVolunteer } = useVolunteers()
  const [search, setSearch] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => { void refreshVolunteers() }, [])

  const cities = useMemo(() => [...new Set(volunteers.map(volunteer => volunteer.city).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [volunteers])
  const availabilities = useMemo(() => [...new Set(volunteers.flatMap(volunteer => volunteer.availability).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [volunteers])
  const matchingVolunteers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return volunteers.filter(volunteer => {
      const matchesSearch = !normalizedSearch || [volunteer.fullName, volunteer.city, volunteer.email, volunteer.mobile].some(value => value.toLowerCase().includes(normalizedSearch))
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

  const removeVolunteer = async () => {
    if (!selectedVolunteer || busy) return
    if (!window.confirm(`Delete the volunteer registration for ${selectedVolunteer.fullName}? This cannot be undone.`)) return
    setBusy(true)
    setFeedback('')
    try {
      await deleteVolunteer(selectedVolunteer.id)
      setSelectedId(null)
      setFeedback('Volunteer registration deleted.')
    } catch (issue) {
      setFeedback(issue instanceof Error ? issue.message : 'Could not delete this volunteer record.')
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
      <td>${escapeHtml(formatRegistrationDate(volunteer.registeredAt))}</td>
    </tr>`).join('')

    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Anbinum Trust - Volunteer Registrations</title>
      <style>
        body{font:12px Arial,sans-serif;color:#182e4d;padding:24px}h1{font:34px Georgia,serif;margin:0 0 8px}p{color:#667487;margin:0 0 20px}
        table{width:100%;border-collapse:collapse}th,td{padding:9px 7px;border:1px solid #d9dfe5;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#f2efe7;font-size:10px;text-transform:uppercase;letter-spacing:.04em}tr{break-inside:avoid}
        @media print{body{padding:12mm}@page{size:landscape;margin:0}}
      </style></head><body><h1>Anbinum Trust - Volunteer Registrations</h1>
      <p>Anbinum Charitable Trust · ${matchingVolunteers.length} ${matchingVolunteers.length === 1 ? 'record' : 'records'} · Generated ${escapeHtml(new Date().toLocaleString())}</p>
      <table><thead><tr><th>S.No.</th><th>Full Name</th><th>Email</th><th>Mobile</th><th>City</th><th>Occupation</th><th>Availability</th><th>Registration Date</th></tr></thead><tbody>${rows}</tbody></table>
      <script>window.addEventListener('load',()=>{window.print()})</script></body></html>`)
    printWindow.document.close()
  }

  return <section className="admin-volunteers" aria-labelledby="admin-volunteers-title">
    <div className="admin-section-heading admin-volunteers-heading">
      <div>
        <div className="eyebrow"><span/> VOLUNTEER REGISTRATIONS</div>
        <h2 id="admin-volunteers-title">Volunteer Management</h2>
        <p>Review registrations, contact volunteers, and manage application status.</p>
      </div>
      <div className="admin-volunteer-heading-actions"><button className="button button-outline" type="button" onClick={exportPdf}><FileDown size={14}/>Export PDF</button><div className="admin-volunteer-total"><strong>{volunteers.length}</strong><span>Total volunteers</span></div></div>
    </div>

    <div className="admin-volunteer-filters">
      <label className="admin-volunteer-search"><span className="sr-only">Search volunteers</span><Search size={16}/><input value={search} onChange={event => { setSearch(event.target.value); setCurrentPage(1) }} placeholder="Search name, city, email or mobile"/></label>
      <label><span className="sr-only">Filter by city</span><select value={cityFilter} onChange={event => { setCityFilter(event.target.value); setCurrentPage(1) }}><option value="">All cities</option>{cities.map(city => <option key={city} value={city}>{city}</option>)}</select></label>
      <label><span className="sr-only">Filter by availability</span><select value={availabilityFilter} onChange={event => { setAvailabilityFilter(event.target.value); setCurrentPage(1) }}><option value="">All availability</option>{availabilities.map(availability => <option key={availability} value={availability}>{availability}</option>)}</select></label>
      <button className="button button-outline admin-volunteer-clear" type="button" onClick={clearFilters}>Clear filters</button>
    </div>

    <div className="admin-volunteer-result-row"><span>{matchingVolunteers.length} matching {matchingVolunteers.length === 1 ? 'volunteer' : 'volunteers'}</span>{feedback && <span role="status">{feedback}</span>}</div>

    {!ready ? <div className="admin-volunteer-empty"><Clock3 size={22}/><p>Loading volunteer records…</p></div> : error ? <div className="admin-volunteer-empty" role="alert"><p>{error}</p><button className="text-link" type="button" onClick={() => void refreshVolunteers()}>Try again</button></div> : matchingVolunteers.length ? <><div className="admin-volunteer-table-wrap"><table className="admin-volunteer-table"><thead><tr><th>S.No.</th><th>Full Name</th><th>Email</th><th>Mobile Number</th><th>City</th><th>Occupation</th><th>Availability</th><th>Registration Date</th><th>View Details</th></tr></thead><tbody>{visibleVolunteers.map((volunteer, index) => <tr key={volunteer.id}><td>{(currentPage - 1) * pageSize + index + 1}</td><td>{volunteer.fullName}</td><td><a href={`mailto:${volunteer.email}`}>{volunteer.email}</a></td><td><a href={`tel:${volunteer.mobile}`}>{volunteer.mobile}</a></td><td>{volunteer.city}</td><td>{volunteer.occupation || '—'}</td><td>{volunteer.availability.join(', ') || '—'}</td><td>{formatRegistrationDate(volunteer.registeredAt)}</td><td><button className="admin-volunteer-view" type="button" onClick={() => setSelectedId(volunteer.id)}><Eye size={14}/>View Details</button></td></tr>)}</tbody></table></div><nav className="admin-volunteer-pagination" aria-label="Volunteer records pages"><span>Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, matchingVolunteers.length)} of {matchingVolunteers.length}</span><div><button type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setCurrentPage(page => Math.max(1, page - 1))}><ChevronLeft size={15}/>Previous</button><span>Page {currentPage} of {pageCount}</span><button type="button" aria-label="Next page" disabled={currentPage === pageCount} onClick={() => setCurrentPage(page => Math.min(pageCount, page + 1))}>Next<ChevronRight size={15}/></button></div></nav></> : <div className="admin-volunteer-empty"><Search size={22}/><p>{volunteers.length ? 'No volunteers match these filters.' : 'No volunteer registrations yet.'}</p>{volunteers.length > 0 && <button className="text-link" type="button" onClick={clearFilters}>Clear filters</button>}</div>}

    {selectedVolunteer && <div className="admin-volunteer-modal-backdrop"><section className="admin-volunteer-modal" role="dialog" aria-modal="true" aria-labelledby="volunteer-detail-title"><button className="admin-volunteer-close" type="button" aria-label="Close volunteer details" onClick={() => setSelectedId(null)}><X size={19}/></button><div className="eyebrow"><span/> VOLUNTEER REGISTRATION</div><h3 id="volunteer-detail-title">{selectedVolunteer.fullName}</h3><div className="admin-volunteer-modal-status"><span>{selectedVolunteer.id}</span><StatusBadge status={selectedVolunteer.status}/></div><dl className="admin-volunteer-details"><div><dt>Email</dt><dd><a href={`mailto:${selectedVolunteer.email}`}>{selectedVolunteer.email}</a></dd></div><div><dt>Mobile number</dt><dd>{selectedVolunteer.mobile ? <a href={`tel:${selectedVolunteer.mobile}`}>{selectedVolunteer.mobile}</a> : '—'}</dd></div><div><dt>City</dt><dd>{selectedVolunteer.city}</dd></div><div><dt>Occupation</dt><dd>{selectedVolunteer.occupation || '—'}</dd></div><div><dt>Availability</dt><dd>{selectedVolunteer.availability.join(', ') || '—'}</dd></div><div><dt>Preferred volunteering activities</dt><dd>{selectedVolunteer.preferredActivities || '—'}</dd></div><div><dt>Registration date</dt><dd>{formatRegistrationDate(selectedVolunteer.registeredAt)}</dd></div><div className="admin-volunteer-detail-message"><dt>Additional information</dt><dd>{selectedVolunteer.message || 'No additional information provided.'}</dd></div></dl><div className="admin-volunteer-modal-actions"><button className="admin-volunteer-delete" type="button" disabled={busy} onClick={() => void removeVolunteer()}><Trash2 size={14}/>Delete</button></div></section></div>}
  </section>
}

