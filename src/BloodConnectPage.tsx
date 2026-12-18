import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowRight, HeartPulse, MapPin, UsersRound, Phone, MessageCircle, Instagram, ClipboardCheck, Stethoscope } from 'lucide-react'
import { apiRequest } from './services/api'

type District = { state: string; district: string }
type DistrictData = { success: boolean; states: string[]; districts: District[] }
type Availability = { success: boolean; availableDonors: number; sameDistrictAvailable: number; sameLocalityAvailable: number; nearbyDistricts: { district: string; availableDonors: number }[]; disclaimer: string }
type AvailabilityRow = { district: string; count: number; nearby: boolean }
const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

function BloodNav() {
  return <nav className="blood-connect-subnav" aria-label="Blood Support pages">
    <NavLink end to="/blood-connect">Find available blood donors</NavLink>
    <NavLink to="/blood-connect/register">Register as a blood donor</NavLink>
    <NavLink to="/blood-connect/request">Request blood</NavLink>
  </nav>
}

function BloodHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return <header className="blood-connect-heading"><span className="blood-kicker"><HeartPulse size={15}/>{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</header>
}

function BloodEmergencyContact() {
  return <aside className="blood-emergency-contact" aria-label="Emergency blood support contact">
    <p><strong>Emergency need?</strong><span>Reach our support team</span></p>
    <a href="tel:+916380691783" aria-label="Call emergency blood support" title="Call"><Phone size={18}/></a>
    <a href="https://wa.me/916380691783" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp emergency blood support" title="WhatsApp"><MessageCircle size={18}/></a>
    <a href="https://www.instagram.com/anbinum/" target="_blank" rel="noopener noreferrer" aria-label="Open Anbinum Trust on Instagram" title="Instagram"><Instagram size={18}/></a>
  </aside>
}

export function BloodConnectHomeSection() {
  return <section className="section home-blood-section"><div className="container home-blood-layout"><div><span className="blood-kicker"><HeartPulse size={15}/> COMMUNITY BLOOD SUPPORT</span><h2>When blood is needed, every connection matters.</h2><p>Request blood support or register as a donor. Availability searches show counts only; donor contact details remain private.</p></div><div className="home-blood-actions"><Link className="button button-dark" to="/blood-connect/request">Request blood<ArrowRight size={16}/></Link><Link className="button button-dark home-blood-register" to="/blood-connect/register">Register as a blood donor<ArrowRight size={16}/></Link></div></div></section>
}

export function BloodConnectPage() {
  const [districtData, setDistrictData] = useState<DistrictData>({ success: false, states: [], districts: [] })
  const [state, setState] = useState('')
  const [district, setDistrict] = useState('')
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searchText, setSearchText] = useState('')
  const [page, setPage] = useState(1)
  const [formValues, setFormValues] = useState({ group: '', locality: '' })
  const pageSize = 5
  useEffect(() => { void apiRequest<DistrictData>('/blood/districts').then(setDistrictData).catch(() => setError('Districts could not be loaded. Please refresh and try again.')) }, [])

  async function searchDonors(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(''); setAvailability(null); setPage(1)
    const query = new URLSearchParams({ blood_group: formValues.group, state, district, locality: formValues.locality.trim() })
    try { setAvailability(await apiRequest<Availability>(`/blood/availability?${query}`)) }
    catch (issue) { setError(issue instanceof Error ? issue.message : 'Unable to check donor availability.') }
    finally { setLoading(false) }
  }

  const rows = useMemo<AvailabilityRow[]>(() => availability ? [
    { district: availability ? district : '', count: availability.sameDistrictAvailable, nearby: false },
    ...availability.nearbyDistricts.map(item => ({ district: item.district, count: item.availableDonors, nearby: true }))
  ].filter(item => item.district.toLowerCase().includes(searchText.trim().toLowerCase())) : [], [availability, district, searchText])
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  const visibleRows = rows.slice((page - 1) * pageSize, page * pageSize)

  return <div className="blood-connect-page">
    <div className="blood-connect-directory container">
      <BloodNav/>
      
      <BloodHeading eyebrow="COMMUNITY BLOOD SUPPORT" title="Find available blood donors"/>
      <section className="blood-search-panel" aria-labelledby="blood-search-title">
        <h2 id="blood-search-title">Search donor availability</h2>
        <form className="blood-directory-filters" onSubmit={searchDonors}>
          <label>Blood group<select value={formValues.group} onChange={event => setFormValues(value => ({ ...value, group: event.target.value }))} required><option value="">Select blood group</option>{groups.map(group => <option key={group}>{group}</option>)}</select></label>
          <label>State<select value={state} onChange={event => { setState(event.target.value); setDistrict('') }} required><option value="">Select state</option>{districtData.states.map(value => <option key={value}>{value}</option>)}</select></label>
          <label>District<select value={district} onChange={event => setDistrict(event.target.value)} required><option value="">Select district</option>{districtData.districts.filter(item => item.state === state).map(item => <option key={item.district}>{item.district}</option>)}</select></label>
          <label>Locality (optional)<input value={formValues.locality} onChange={event => setFormValues(value => ({ ...value, locality: event.target.value }))} maxLength={120}/></label>
          <button className="blood-directory-search-button" type="submit" disabled={loading || !districtData.districts.length}>{loading ? 'Searching…' : 'Search'}<ArrowRight size={16}/></button>
        </form>
      </section>
      <BloodEmergencyContact/>

      <section className="blood-search-results" aria-labelledby="blood-results-title">
        <div className="blood-results-heading"><h2 id="blood-results-title">Search results</h2>{availability && <label className="blood-results-search">Search results<input aria-label="Search result districts" value={searchText} onChange={event => { setSearchText(event.target.value); setPage(1) }} placeholder="Search district"/></label>}</div>
        {error && <p className="blood-feedback error" role="alert">{error}</p>}
        {availability && <div className="blood-results-summary"><strong>{availability.availableDonors}</strong> available donor{availability.availableDonors === 1 ? '' : 's'} found across this district and configured nearby districts.</div>}
        {availability && rows.length > 0 ? <><div className="blood-results-table-wrap"><table className="blood-results-table"><thead><tr><th>S.No.</th><th>District</th><th>Blood group</th><th>Availability</th><th>Action</th></tr></thead><tbody>{visibleRows.map((item, index) => <tr key={`${item.district}-${item.nearby}`}><td>{(page - 1) * pageSize + index + 1}</td><td>{item.district}{item.nearby && <small className="blood-nearby-tag">Nearby district</small>}</td><td>{formValues.group}</td><td>{item.count} donor{item.count === 1 ? '' : 's'}</td><td><Link to="/blood-connect/request" className="blood-result-action">Request blood<ArrowRight size={14}/></Link></td></tr>)}</tbody></table></div><div className="blood-results-pagination"><span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, rows.length)} of {rows.length} districts</span><div><button type="button" disabled={page === 1} onClick={() => setPage(value => Math.max(1, value - 1))}>Previous</button><span>Page {page} of {pageCount}</span><button type="button" disabled={page === pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))}>Next</button></div></div></> : availability ? <div className="blood-results-empty"><MapPin size={30}/><p>No configured nearby districts or matching availability were found.</p></div> : !error && <div className="blood-results-empty"><MapPin size={30}/><p>Select a blood group and location to see availability.</p></div>}
        {availability && <p className="blood-result-disclaimer">{availability.disclaimer}</p>}
      </section>
      <section className="blood-information-section" aria-labelledby="blood-info-title">
        <header className="blood-info-heading"><span className="blood-kicker">DONATE SAFELY · GIVE VOLUNTARILY</span><h2 id="blood-info-title">A simple gift can make a meaningful difference.</h2><p>Learn the general whole-blood donation requirements, how often you may donate, and what to expect. A licensed blood centre makes the final eligibility decision.</p></header>
        <div className="blood-info-overview">
          <figure className="blood-information-image"><img src="/blood_connect.jpg" alt="Illustration of hands holding a heart with a blood donation line" loading="lazy"/><figcaption>Blood donation is voluntary. Donor health and recipient safety come first.</figcaption></figure>
          <div className="blood-eligibility-card" aria-labelledby="blood-eligibility-title">
            <div className="blood-eligibility-title"><span><ClipboardCheck size={20}/></span><div><span className="blood-kicker">WHO MAY DONATE?</span><h3 id="blood-eligibility-title">Whole-blood requirements in India</h3></div></div>
            <div className="blood-eligibility-table-wrap"><table className="blood-eligibility-table"><tbody>
              <tr><th scope="row">Age</th><td>18–60 for a first-time donor; up to 65 for repeat donors.</td></tr>
              <tr><th scope="row">Weight</th><td>At least 45 kg for 350 mL; over 55 kg for 450 mL.</td></tr>
              <tr><th scope="row">Haemoglobin</th><td>At least 12.5 g/dL for whole-blood donation.</td></tr>
              <tr><th scope="row">How often</th><td>At least 90 days between whole-blood donations for men, and 120 days for women.</td></tr>
              <tr><th scope="row">Health check</th><td>Must be well on the day and pass the blood centre’s medical-history and physical screening.</td></tr>
            </tbody></table></div>
            <p className="blood-eligibility-caveat">These are general criteria from India’s e-RaktKosh 2025 donor-selection guidance. Illness, medicines, recent procedures, pregnancy and other factors may affect eligibility or require deferral. Blood-centre staff make the final decision.</p>
          </div>
        </div>

        <section className="blood-donation-process" aria-labelledby="blood-process-title"><div className="blood-info-section-heading"><span className="blood-kicker">HOW IT WORKS</span><h2 id="blood-process-title">Three steps to donate</h2><p>The blood centre guides you through each step and confirms whether it is safe for you to donate that day.</p></div><ol className="blood-process-steps">
          <li><span className="blood-process-icon"><ClipboardCheck size={21}/></span><small>01</small><h3>Registration</h3><p>Share your details and health history with the blood centre team.</p></li>
          <li><span className="blood-process-icon"><Stethoscope size={21}/></span><small>02</small><h3>Health screening</h3><p>Trained staff check your health, vital signs and haemoglobin, then confirm eligibility.</p></li>
          <li><span className="blood-process-icon"><HeartPulse size={21}/></span><small>03</small><h3>Donation day</h3><p>If accepted, your donation is collected using sterile equipment. Rest and follow the staff’s aftercare advice.</p></li>
        </ol></section>
        <p className="blood-information-source">Requirements and deferrals may change; follow your local blood centre’s instructions. Read the <a href="https://www.eraktkosh.mohfw.gov.in/BLDAHIMS/bloodbank/about.cnt?hmode=DOWNLOADDOCUMENTNHRM&amp;type=20" target="_blank" rel="noopener noreferrer">e-RaktKosh 2025 donor-selection guidelines</a> and <a href="https://www.who.int/campaigns/world-blood-donor-day/who-can-give-blood" target="_blank" rel="noopener noreferrer">WHO donor guidance</a>. A donor match is not a guarantee of medical compatibility.</p>
      </section>
    </div>
  </div>
}

function useBloodDistricts() {
  const [data, setData] = useState<DistrictData>({ success: false, states: [], districts: [] })
  const [districtError, setDistrictError] = useState('')
  useEffect(() => { void apiRequest<DistrictData>('/blood/districts').then(setData).catch(() => setDistrictError('District list could not be loaded. Please refresh and try again.')) }, [])
  return { data, districtError }
}

function BloodSubmissionPage({ kind }: { kind: 'donor' | 'request' }) {
  const isDonor = kind === 'donor'
  const { data: districtData, districtError } = useBloodDistricts()
  const [state, setState] = useState('')
  const [district, setDistrict] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ error?: string; success?: string }>({})
  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const districts = districtData.districts.filter(item => item.state === state)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage({})
    const element = event.currentTarget
    const values = new FormData(element)
    const lastDonationDate = String(values.get('last_donation_date') || '').trim()
    if (isDonor) {
      if (!lastDonationDate) {
        setMessage({ error: 'Last donation date is required.' })
        return
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(lastDonationDate) || Number.isNaN(Date.parse(`${lastDonationDate}T00:00:00Z`)) || new Date(`${lastDonationDate}T00:00:00Z`).toISOString().slice(0, 10) !== lastDonationDate) {
        setMessage({ error: 'Last donation date must be a valid date.' })
        return
      }
      if (lastDonationDate > today) {
        setMessage({ error: 'Last donation date cannot be in the future.' })
        return
      }
    }
    setBusy(true)
    const common = { blood_group: String(values.get('blood_group') || ''), state, district, locality: String(values.get('locality') || '').trim() }
    const payload = isDonor ? {
      ...common, full_name: String(values.get('full_name') || '').trim(), phone: String(values.get('phone') || '').trim(), email: String(values.get('email') || '').trim() || null,
      gender: String(values.get('gender') || ''), age: Number(values.get('age')), last_donation_date: lastDonationDate, contact_consent: values.get('contact_consent') === 'on', pincode: Number(values.get('pincode'))
    } : {
      ...common, patient_name: String(values.get('patient_name') || '').trim(), requester_phone: String(values.get('requester_phone') || '').trim(), requester_email: String(values.get('requester_email') || '').trim() || null,
      age: Number(values.get('age')), pincode: Number(values.get('pincode')), units_required: Number(values.get('units_required')), hospital_name: String(values.get('hospital_name') || '').trim(), required_date: String(values.get('required_date') || '')
    }
    try {
      const result = await apiRequest<{ success: boolean; message: string }>(isDonor ? '/blood/donors' : '/blood/requests', { method: 'POST', body: JSON.stringify(payload) })
      setMessage({ success: result.message }); element.reset(); setState(''); setDistrict('')
    } catch (issue) { setMessage({ error: issue instanceof Error ? issue.message : 'Submission failed. Please try again.' }) }
    finally { setBusy(false) }
  }

  return <div className="blood-connect-page"><main className="blood-connect-subpage container"><BloodNav/><BloodHeading eyebrow={isDonor ? 'DONOR REGISTRATION' : 'BLOOD REQUEST'} title={isDonor ? 'Register as a blood donor' : 'Request blood'}/>
    <section className="blood-subpage-panel"><div className="blood-panel-heading"><span className="blood-icon">{isDonor ? <UsersRound/> : <HeartPulse/>}</span><div><h2>{isDonor ? 'Donor information' : 'Patient and hospital information'}</h2><p>{isDonor ? 'Fields marked required are needed to register.' : 'New requests are submitted with open status for admin review.'}</p></div></div>
      {districtError && <p className="blood-feedback error" role="alert">{districtError}</p>}
      <form className="blood-form-grid" onSubmit={event => void submit(event)}>
        {isDonor ? <><label>Full name<input name="full_name" required maxLength={100}/></label><label>Phone number<input name="phone" type="tel" required pattern="[+0-9() -]{7,20}" title="Enter a valid phone number"/></label><label>Email (optional)<input name="email" type="email"/></label><label>Gender<select name="gender" required defaultValue=""><option value="" disabled>Select gender</option><option>Male</option><option>Female</option><option>Other</option></select></label><label>Age<input name="age" type="number" min="18" max="100" step="1" required/></label></> : <><label>Patient name<input name="patient_name" required maxLength={100}/></label><label>Requester phone<input name="requester_phone" type="tel" required pattern="[+0-9() -]{7,20}" title="Enter a valid phone number"/></label><label>Requester email (optional)<input name="requester_email" type="email"/></label><label>Patient age<input name="age" type="number" min="0" max="120" step="1" required/></label></>}
        <label>Blood group<select name="blood_group" required defaultValue=""><option value="" disabled>Select blood group</option>{groups.map(group => <option key={group}>{group}</option>)}</select></label>
        {!isDonor && <><label>Units required<input name="units_required" type="number" min="1" max="20" required/></label><label>Required date<input name="required_date" type="date" min={today} required/></label><label>Hospital name<input name="hospital_name" required maxLength={160}/></label></>}
        <label>State<select required value={state} onChange={event => { setState(event.target.value); setDistrict('') }}><option value="">Select state</option>{districtData.states.map(value => <option key={value}>{value}</option>)}</select></label>
        <label>District<select name="district" required value={district} onChange={event => setDistrict(event.target.value)}><option value="">Select district</option>{districts.map(item => <option key={item.district}>{item.district}</option>)}</select></label>
        <label>Locality<input name="locality" required maxLength={120}/></label>
        {!isDonor && <label>Pincode<input name="pincode" type="number" inputMode="numeric" min="100000" max="999999" step="1" pattern="[0-9]{6}" required title="Enter a valid 6-digit Indian pincode"/></label>}
        {isDonor && <><label>Pincode<input name="pincode" type="number" inputMode="numeric" min="100000" max="999999" step="1" pattern="[0-9]{6}" required title="Enter a valid 6-digit Indian pincode"/></label><label>Last donation date<input name="last_donation_date" type="date" max={today} required onInvalid={event => { if (event.currentTarget.validity.valueMissing) event.currentTarget.setCustomValidity('Last donation date is required.'); else if (event.currentTarget.validity.rangeOverflow) event.currentTarget.setCustomValidity('Last donation date cannot be in the future.'); else event.currentTarget.setCustomValidity('') }} onChange={event => event.currentTarget.setCustomValidity('')}/></label><label className="blood-consent blood-form-wide"><input name="contact_consent" type="checkbox" required/> I consent to the trust contacting me about a blood requirement.</label></>}
        {message.error && <p className="blood-feedback error blood-form-wide" role="alert">{message.error}</p>}{message.success && <p className="blood-feedback success blood-form-wide" role="status">{message.success}</p>}
        <button className="button button-dark blood-form-wide" disabled={busy || Boolean(districtError)}>{busy ? 'Submitting…' : isDonor ? 'Register as a blood donor' : 'Submit blood request'}<ArrowRight size={16}/></button>
      </form>
    </section>
    <div className="blood-subpage-backlink"><Link to="/blood-connect">← Find available blood donors</Link>{isDonor ? <Link to="/blood-connect/request">Need blood? Request blood</Link> : <Link to="/blood-connect/register">Want to help? Register as a blood donor</Link>}</div>
  </main></div>
}

export function BloodDonorRegistrationPage() { return <BloodSubmissionPage kind="donor"/> }
export function BloodRequestPage() { return <BloodSubmissionPage kind="request"/> }
