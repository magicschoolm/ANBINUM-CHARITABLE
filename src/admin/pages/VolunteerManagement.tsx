import { useEffect, useMemo, useState } from 'react'
import { Check, Clock3, Download, Eye, Search, Trash2, X } from 'lucide-react'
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
  const { volunteers, ready, error, refreshVolunteers, updateVolunteer, deleteVolunteer } = useVolunteers()
  const [search, setSearch] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)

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
  const selectedVolunteer = volunteers.find(volunteer => volunteer.id === selectedId) || null

  const changeStatus = async (status: VolunteerStatus) => {
    if (!selectedVolunteer || busy) return
    setBusy(true)
    setFeedback('')
    try {
      await updateVolunteer(selectedVolunteer.id, { status })
      setFeedback(`${selectedVolunteer.fullName} is now ${status.toLowerCase()}.`)
    } catch {
      setFeedback('Could not update this volunteer record.')
    } finally {
      setBusy(false)
    }
  }

  const removeVolunteer = async () => {
    if (!selectedVolunteer || busy) return
    if (!window.confirm(`Delete the volunteer registration for ${selectedVolunteer.fullName}? This cannot be undone.`)) return
    setBusy(true)
    setFeedback('')
    try {
      await deleteVolunteer(selectedVolunteer.id)
      setSelectedId(null)
      setFeedback('Volunteer registration deleted.')
    } catch {
      setFeedback('Could not delete this volunteer record.')
    } finally {
      setBusy(false)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setCityFilter('')
    setAvailabilityFilter('')
  }

  const downloadJson = () => {
    const file = new Blob([JSON.stringify({ volunteers }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = 'anbinum-volunteers.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return <section className="admin-volunteers" aria-labelledby="admin-volunteers-title">
    <div className="admin-section-heading admin-volunteers-heading">
      <div>
        <div className="eyebrow"><span/> VOLUNTEER REGISTRATIONS</div>
        <h2 id="admin-volunteers-title">Volunteer Management</h2>
        <p>Review registrations, contact volunteers, and manage application status.</p>
      </div>
      <div className="admin-volunteer-heading-actions"><button className="button button-outline" type="button" onClick={downloadJson}><Download size={14}/>Export JSON</button><div className="admin-volunteer-total"><strong>{volunteers.length}</strong><span>Total volunteers</span></div></div>
    </div>

    <div className="admin-volunteer-filters">
      <label className="admin-volunteer-search"><span className="sr-only">Search volunteers</span><Search size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name, city, email or mobile"/></label>
      <label><span className="sr-only">Filter by city</span><select value={cityFilter} onChange={event => setCityFilter(event.target.value)}><option value="">All cities</option>{cities.map(city => <option key={city} value={city}>{city}</option>)}</select></label>
      <label><span className="sr-only">Filter by availability</span><select value={availabilityFilter} onChange={event => setAvailabilityFilter(event.target.value)}><option value="">All availability</option>{availabilities.map(availability => <option key={availability} value={availability}>{availability}</option>)}</select></label>
      <button className="button button-outline admin-volunteer-clear" type="button" onClick={clearFilters}>Clear filters</button>
    </div>

    <div className="admin-volunteer-result-row"><span>{matchingVolunteers.length} matching {matchingVolunteers.length === 1 ? 'volunteer' : 'volunteers'}</span>{feedback && <span role="status">{feedback}</span>}</div>

    {!ready ? <div className="admin-volunteer-empty"><Clock3 size={22}/><p>Loading volunteer records…</p></div> : error ? <div className="admin-volunteer-empty" role="alert"><p>{error}</p><button className="text-link" type="button" onClick={() => void refreshVolunteers()}>Try again</button></div> : matchingVolunteers.length ? <div className="admin-volunteer-table-wrap"><table className="admin-volunteer-table"><thead><tr><th>Volunteer ID</th><th>Full Name</th><th>Email</th><th>Mobile Number</th><th>City</th><th>Availability</th><th>Registration Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{matchingVolunteers.map(volunteer => <tr key={volunteer.id}><td className="admin-volunteer-id" title={volunteer.id}>{volunteer.id}</td><td>{volunteer.fullName}</td><td><a href={`mailto:${volunteer.email}`}>{volunteer.email}</a></td><td><a href={`tel:${volunteer.mobile}`}>{volunteer.mobile}</a></td><td>{volunteer.city}</td><td>{volunteer.availability.join(', ') || '—'}</td><td>{formatRegistrationDate(volunteer.registeredAt)}</td><td><StatusBadge status={volunteer.status}/></td><td><button className="admin-volunteer-view" type="button" onClick={() => setSelectedId(volunteer.id)}><Eye size={14}/>View Details</button></td></tr>)}</tbody></table></div> : <div className="admin-volunteer-empty"><Search size={22}/><p>{volunteers.length ? 'No volunteers match these filters.' : 'No volunteer registrations yet.'}</p>{volunteers.length > 0 && <button className="text-link" type="button" onClick={clearFilters}>Clear filters</button>}</div>}

    {selectedVolunteer && <div className="admin-volunteer-modal-backdrop"><section className="admin-volunteer-modal" role="dialog" aria-modal="true" aria-labelledby="volunteer-detail-title"><button className="admin-volunteer-close" type="button" aria-label="Close volunteer details" onClick={() => setSelectedId(null)}><X size={19}/></button><div className="eyebrow"><span/> VOLUNTEER REGISTRATION</div><h3 id="volunteer-detail-title">{selectedVolunteer.fullName}</h3><div className="admin-volunteer-modal-status"><span>{selectedVolunteer.id}</span><StatusBadge status={selectedVolunteer.status}/></div><dl className="admin-volunteer-details"><div><dt>Email</dt><dd><a href={`mailto:${selectedVolunteer.email}`}>{selectedVolunteer.email}</a></dd></div><div><dt>Mobile number</dt><dd><a href={`tel:${selectedVolunteer.mobile}`}>{selectedVolunteer.mobile}</a></dd></div><div><dt>City</dt><dd>{selectedVolunteer.city}</dd></div><div><dt>Availability</dt><dd>{selectedVolunteer.availability.join(', ') || '—'}</dd></div><div><dt>Preferred volunteering activities</dt><dd>{selectedVolunteer.preferredActivities || '—'}</dd></div><div><dt>Registration date</dt><dd>{formatRegistrationDate(selectedVolunteer.registeredAt)}</dd></div><div className="admin-volunteer-detail-message"><dt>Additional information</dt><dd>{selectedVolunteer.message || 'No additional information provided.'}</dd></div></dl><div className="admin-volunteer-modal-actions"><span>Update status</span><button className="button button-outline" type="button" disabled={busy || selectedVolunteer.status === 'Pending'} onClick={() => void changeStatus('Pending')}>Pending</button><button className="button button-dark" type="button" disabled={busy || selectedVolunteer.status === 'Approved'} onClick={() => void changeStatus('Approved')}><Check size={14}/>Approve</button><button className="button button-outline" type="button" disabled={busy || selectedVolunteer.status === 'Rejected'} onClick={() => void changeStatus('Rejected')}>Reject</button><button className="admin-volunteer-delete" type="button" disabled={busy} onClick={() => void removeVolunteer()}><Trash2 size={14}/>Delete</button></div></section></div>}
  </section>
}

