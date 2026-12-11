import { useEffect, useMemo, useState } from 'react'
import { Activity, Download, Eye, HeartPulse, Search, Trash2, X } from 'lucide-react'
import { apiRequest } from '../../services/api'

type Donor = { id: string | number; full_name: string; phone: string; email: string | null; blood_group: string; state: string; district: string; city: string; area: string; last_donation_date: string | null; is_available: number; contact_consent: number; created_at: string; updated_at: string }
type BloodRequest = { id: string | number; requester_phone: string; requester_email: string | null; patient_name: string; blood_group: string; units_required: number; hospital_name: string; state: string; district: string; city: string; area: string; required_date: string; request_status: string; admin_notes: string | null; created_at: string; updated_at: string }
type ApiList<T> = { success: boolean; total: number; donors?: T[]; requests?: T[] }
type BloodMatch = { success: boolean; donors: Donor[]; disclaimer: string }
type Tab = 'donors' | 'requests'
const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const escapeHtml = (value: unknown) => String(value ?? '—').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)

function exportPdf(title: string, headings: string[], rows: unknown[][]) {
  const popup = window.open('', '_blank', 'width=1100,height=800')
  if (!popup) throw new Error('Allow pop-ups for this site to export the PDF.')
  popup.opener = null
  const date = new Date().toLocaleString()
  const table = `<table><thead><tr>${headings.map(value => `<th>${escapeHtml(value)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(value => `<td>${escapeHtml(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Anbinum Trust - ${escapeHtml(title)}</title><style>@page{size:A4 landscape;margin:14mm}@page{@bottom-center{content:'Page ' counter(page) ' of ' counter(pages);font:9px Arial,sans-serif;color:#667}}body{font:11px Arial,sans-serif;color:#172f52}h1{font:25px Georgia,serif;margin:0 0 6px}.brand{font-size:14px;font-weight:bold;margin-bottom:18px}.meta{margin:0 0 16px;color:#536477;font-size:10px}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #c8ced3;padding:7px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#e9edf0;font-size:9px;text-transform:uppercase}tr{break-inside:avoid}thead{display:table-header-group}tfoot{display:table-footer-group}@media screen{body{padding:20px}.print{margin:18px 0;padding:9px 15px;background:#172f52;color:white;border:0;cursor:pointer}}</style></head><body><div class="brand">Anbinum Charitable Trust</div><h1>Anbinum Trust – Blood Connect · ${escapeHtml(title)}</h1><p class="meta">${rows.length} records · Downloaded ${escapeHtml(date)}</p>${table}<button class="print">Save as PDF / Print</button></body></html>`)
  popup.document.close()
  popup.document.querySelector('.print')?.addEventListener('click', () => popup.print())
}

export function BloodConnect() {
  const [tab, setTab] = useState<Tab>('donors')
  const [donors, setDonors] = useState<Donor[]>([])
  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('')
  const [availability, setAvailability] = useState('')
  const [district, setDistrict] = useState('')
  const [status, setStatus] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [selectedDonor, setSelectedDonor] = useState<Donor | null>(null)
  const [selectedRequest, setSelectedRequest] = useState<BloodRequest | null>(null)
  const [matches, setMatches] = useState<Donor[] | null>(null)
  const [matchesError, setMatchesError] = useState('')
  const [matchDisclaimer, setMatchDisclaimer] = useState('')
  const [busyId, setBusyId] = useState<string | number | null>(null)
  const [notice, setNotice] = useState('')

  async function load() {
    setLoading(true); setError('')
    try {
      const [donorResult, requestResult] = await Promise.all([
        apiRequest<ApiList<Donor>>('/api/admin/blood/donors'), apiRequest<ApiList<BloodRequest>>('/api/admin/blood/requests')
      ])
      setDonors(donorResult.donors || []); setRequests(requestResult.requests || [])
    } catch (issue) { setError(issue instanceof Error ? issue.message : 'Could not load Blood Connect records.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  const donorDistricts = useMemo(() => [...new Set(donors.map(donor => donor.district).filter(Boolean))].sort(), [donors])
  const visibleDonors = useMemo(() => donors.filter(donor => {
    const term = search.trim().toLowerCase()
    return (!term || [donor.full_name, donor.blood_group, donor.state, donor.district, donor.city].some(value => value?.toLowerCase().includes(term))) && (!group || donor.blood_group === group) && (!availability || String(Boolean(donor.is_available)) === availability)
  }), [donors, search, group, availability])
  const visibleRequests = useMemo(() => requests.filter(item => {
    const term = search.trim().toLowerCase()
    return (!term || [item.patient_name, item.hospital_name, item.requester_phone, item.requester_email, item.district, item.city, item.blood_group].some(value => value?.toLowerCase().includes(term))) && (!group || item.blood_group === group) && (!district || item.district.toLowerCase() === district.toLowerCase()) && (!status || item.request_status.toLowerCase() === status) && (!fromDate || item.required_date >= fromDate) && (!toDate || item.required_date <= toDate)
  }), [requests, search, group, district, status, fromDate, toDate])
  function resetFilters() { setSearch(''); setGroup(''); setAvailability(''); setDistrict(''); setStatus(''); setFromDate(''); setToDate('') }

  async function deleteDonor(donor: Donor) {
    if (!window.confirm(`Delete blood donor registration for ${donor.full_name}? This cannot be undone.`)) return
    setBusyId(donor.id); setNotice(''); setError('')
    try { await apiRequest(`/api/admin/blood/donors/${encodeURIComponent(String(donor.id))}`, { method: 'DELETE' }); setDonors(list => list.filter(item => item.id !== donor.id)); setSelectedDonor(null); setNotice('Donor entry deleted.') }
    catch (issue) { setError(issue instanceof Error ? issue.message : 'Could not delete donor.') }
    finally { setBusyId(null) }
  }
  async function viewMatches(item: BloodRequest) {
    setSelectedRequest(item); setMatches(null); setMatchesError(''); setMatchDisclaimer('')
    try { const result = await apiRequest<BloodMatch>(`/api/admin/blood/matches/${encodeURIComponent(String(item.id))}`); setMatches(result.donors); setMatchDisclaimer(result.disclaimer) }
    catch (issue) { setMatchesError(issue instanceof Error ? issue.message : 'Could not load donor matches.') }
  }
  function download() {
    try {
      if (tab === 'donors') exportPdf('Donor Registrations', ['Full name', 'Blood group', 'Phone', 'Email', 'State', 'District', 'City', 'Area', 'Availability', 'Last donation', 'Registered'], visibleDonors.map(item => [item.full_name, item.blood_group, item.phone, item.email, item.state, item.district, item.city, item.area, item.is_available ? 'Available' : 'Unavailable', item.last_donation_date, item.created_at]))
      else exportPdf('Blood Requests', ['Patient', 'Blood group', 'Units', 'Hospital', 'Requester phone', 'Requester email', 'State', 'District', 'City', 'Area', 'Required date', 'Status', 'Received'], visibleRequests.map(item => [item.patient_name, item.blood_group, item.units_required, item.hospital_name, item.requester_phone, item.requester_email, item.state, item.district, item.city, item.area, item.required_date, item.request_status, item.created_at]))
    } catch (issue) { setError(issue instanceof Error ? issue.message : 'Could not export PDF.') }
  }

  return <section className="admin-blood" aria-labelledby="blood-admin-heading">
    <div className="admin-page-heading"><div className="eyebrow"><span/> BLOOD CONNECT</div><h1 id="blood-admin-heading">Blood Connect</h1><p>Review donor registrations and blood requests. Donor entries may only be deleted.</p></div>
    <div className="blood-admin-toolbar"><div className="admin-tabs" role="tablist" aria-label="Blood Connect records"><button role="tab" aria-selected={tab === 'donors'} className={tab === 'donors' ? 'selected' : ''} onClick={() => { setTab('donors'); resetFilters() }}>Donors ({donors.length})</button><button role="tab" aria-selected={tab === 'requests'} className={tab === 'requests' ? 'selected' : ''} onClick={() => { setTab('requests'); resetFilters() }}>Blood requests ({requests.length})</button></div><button type="button" className="button button-outline" onClick={download}><Download size={15}/>Export PDF</button></div>
    <div className="blood-admin-filters"><label className="blood-admin-search"><Search size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={tab === 'donors' ? 'Search name, blood group, state, district or city' : 'Search patient, hospital, contact or location'}/></label><select aria-label="Filter by blood group" value={group} onChange={event => setGroup(event.target.value)}><option value="">All blood groups</option>{groups.map(value => <option key={value}>{value}</option>)}</select>{tab === 'donors' ? <select aria-label="Filter by availability" value={availability} onChange={event => setAvailability(event.target.value)}><option value="">All availability</option><option value="true">Available</option><option value="false">Unavailable</option></select> : <><select aria-label="Filter by district" value={district} onChange={event => setDistrict(event.target.value)}><option value="">All districts</option>{donorDistricts.map(value => <option key={value}>{value}</option>)}</select><select aria-label="Filter by status" value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option>{['open', 'fulfilled', 'cancelled', 'closed'].map(value => <option key={value}>{value}</option>)}</select><label className="blood-admin-date">From<input type="date" value={fromDate} onChange={event => setFromDate(event.target.value)}/></label><label className="blood-admin-date">To<input type="date" value={toDate} onChange={event => setToDate(event.target.value)}/></label></>}<button className="button button-outline" onClick={resetFilters}>Clear filters</button></div>
    {notice && <p className="blood-admin-notice" role="status">{notice}</p>}{error && <p className="blood-admin-error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error"><X size={14}/></button></p>}
    {loading ? <div className="admin-empty" role="status">Loading Blood Connect records…</div> : tab === 'donors' ? <><p className="blood-admin-count">{visibleDonors.length} matching donors</p>{visibleDonors.length ? <div className="blood-admin-table-wrap"><table className="blood-admin-table"><thead><tr><th>Name</th><th>Blood group</th><th>Phone</th><th>Email</th><th>District</th><th>City</th><th>Availability</th><th>Actions</th></tr></thead><tbody>{visibleDonors.map(item => <tr key={item.id}><td>{item.full_name}</td><td><strong className="blood-type-pill">{item.blood_group}</strong></td><td>{item.phone}</td><td>{item.email || '—'}</td><td>{item.district}, {item.state}</td><td>{item.city}</td><td>{item.is_available ? 'Available' : 'Unavailable'}</td><td><button className="blood-admin-action" onClick={() => setSelectedDonor(item)} aria-label={`View ${item.full_name}`}><Eye size={15}/>View</button><button className="blood-admin-delete" disabled={busyId === item.id} onClick={() => void deleteDonor(item)} aria-label={`Delete ${item.full_name}`}><Trash2 size={14}/></button></td></tr>)}</tbody></table></div> : <div className="admin-empty"><HeartPulse size={22}/><p>No donor records match these filters.</p></div>}</> : <><p className="blood-admin-count">{visibleRequests.length} matching blood requests</p>{visibleRequests.length ? <div className="blood-admin-table-wrap"><table className="blood-admin-table"><thead><tr><th>Patient</th><th>Blood group</th><th>Units</th><th>Hospital</th><th>District</th><th>Required date</th><th>Status</th><th>Details</th></tr></thead><tbody>{visibleRequests.map(item => <tr key={item.id}><td>{item.patient_name}</td><td><strong className="blood-type-pill">{item.blood_group}</strong></td><td>{item.units_required}</td><td>{item.hospital_name}</td><td>{item.district}, {item.state}</td><td>{item.required_date}</td><td>{item.request_status}</td><td><button className="blood-admin-action" onClick={() => void viewMatches(item)}><Eye size={15}/>View details</button></td></tr>)}</tbody></table></div> : <div className="admin-empty"><Activity size={22}/><p>No blood requests match these filters.</p></div>}</>}
    {(selectedDonor || selectedRequest) && <div className="blood-admin-backdrop" onClick={() => { setSelectedDonor(null); setSelectedRequest(null) }}><section className="blood-admin-modal" role="dialog" aria-modal="true" aria-labelledby="blood-modal-title" onClick={event => event.stopPropagation()}><button className="blood-admin-close" onClick={() => { setSelectedDonor(null); setSelectedRequest(null) }} aria-label="Close details"><X/></button><div className="eyebrow"><span/> BLOOD CONNECT DETAILS</div>{selectedDonor ? <><h2 id="blood-modal-title">{selectedDonor.full_name}</h2><dl>{Object.entries({ 'Blood group': selectedDonor.blood_group, Phone: selectedDonor.phone, Email: selectedDonor.email, State: selectedDonor.state, District: selectedDonor.district, City: selectedDonor.city, Area: selectedDonor.area, Availability: selectedDonor.is_available ? 'Available' : 'Unavailable', 'Last donation': selectedDonor.last_donation_date, 'Contact consent': selectedDonor.contact_consent ? 'Yes' : 'No', Registered: selectedDonor.created_at }).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl><button className="blood-admin-delete-text" disabled={busyId === selectedDonor.id} onClick={() => void deleteDonor(selectedDonor)}><Trash2 size={15}/>Delete donor</button></> : selectedRequest && <><h2 id="blood-modal-title">{selectedRequest.patient_name} · {selectedRequest.blood_group}</h2><dl>{Object.entries({ 'Requester phone': selectedRequest.requester_phone, 'Requester email': selectedRequest.requester_email, 'Units required': selectedRequest.units_required, Hospital: selectedRequest.hospital_name, State: selectedRequest.state, District: selectedRequest.district, City: selectedRequest.city, Area: selectedRequest.area, 'Required date': selectedRequest.required_date, Status: selectedRequest.request_status, 'Admin notes': selectedRequest.admin_notes, Received: selectedRequest.created_at }).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl><h3>Available donor matches</h3>{matchesError ? <p className="blood-admin-error" role="alert">{matchesError}</p> : matches === null ? <p>Loading matches…</p> : matches.length ? <div className="blood-match-list">{matches.map(donor => <article key={donor.id}><strong>{donor.full_name} · {donor.blood_group}</strong><span>{donor.phone}{donor.email ? ` · ${donor.email}` : ''}</span><small>{donor.city}, {donor.district}{donor.area ? ` · ${donor.area}` : ''}</small></article>)}</div> : <p>No matching available donors were found in the selected district or configured nearby districts.</p>}<p className="blood-match-disclaimer">{matchDisclaimer}</p></>}</section></div>}
  </section>
}
