import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { CheckCircle2, Clock3, CreditCard, Download, Eye, Pencil, Search, ShieldCheck, Upload, X } from 'lucide-react'
import {
  issueIdCard,
  listTrustees,
  updateIdCardStatus,
  updateTrustee,
  uploadTrusteePhoto,
  type IdCard,
  type TrusteeRecord
} from '../../services/idCardService'
import { IdCardPanel } from '../components/IdCardModal'

const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const TRUSTEE_STATUS_OPTIONS = ['Active', 'Inactive', 'Approved', 'Pending', 'Suspended', 'Revoked']
const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const ACCEPTED_PHOTO_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])

type OrderedSlot =
  | { kind: 'trustee'; positionLabel: string; trustee: TrusteeRecord }
  | { kind: 'vacant'; positionLabel: string; slotId: string }

type EditFormState = {
  fullName: string
  designation: string
  email: string
  mobile: string
  city: string
  occupation: string
  address: string
  bloodGroup: string
  dateOfBirth: string
  appointedAt: string
  photoUrl: string
  status: string
}

const escapeHtml = (value: unknown) =>
  String(value ?? '—').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]!)

function parseSlotPosition(trustee: TrusteeRecord): number | null {
  if (typeof trustee.position === 'number' && trustee.position > 0) return trustee.position
  const match = trustee.id.trim().match(/(\d+)$/)
  return match ? Number(match[1]) : null
}

function buildOrderedSlots(trustees: TrusteeRecord[]): OrderedSlot[] {
  const byPos = new Map<number, TrusteeRecord>()
  const extras: TrusteeRecord[] = []
  let maxPos = 11

  for (const trustee of trustees) {
    const pos = parseSlotPosition(trustee)
    if (pos !== null && pos > 0 && !byPos.has(pos)) {
      byPos.set(pos, trustee)
      if (pos > maxPos) maxPos = pos
    } else {
      extras.push(trustee)
    }
  }

  const slots: OrderedSlot[] = []
  for (let pos = 1; pos <= maxPos; pos += 1) {
    const positionLabel = String(pos).padStart(3, '0')
    const found = byPos.get(pos)
    if (found) {
      slots.push({ kind: 'trustee', positionLabel, trustee: found })
    } else {
      slots.push({ kind: 'vacant', positionLabel, slotId: `trustee-${positionLabel}` })
    }
  }

  extras.sort((a, b) => a.id.localeCompare(b.id))
  for (const extra of extras) {
    slots.push({ kind: 'trustee', positionLabel: extra.id, trustee: extra })
  }

  return slots
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'T'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function formatDateValue(value?: string | null): string {
  if (!value) return 'Not provided'
  const trimmed = value.trim()
  if (!trimmed) return 'Not provided'
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
  const parsed = new Date(trimmed)
  return Number.isNaN(parsed.getTime()) ? trimmed : parsed.toLocaleString()
}

function exportTrusteesPdf(slots: OrderedSlot[]) {
  const popup = window.open('', '_blank', 'width=1280,height=820')
  if (!popup) throw new Error('Allow pop-ups for this site to export the PDF.')
  popup.opener = null
  const headings = [
    'Position / ID',
    'Full Name',
    'Designation',
    'Status',
    'Mobile',
    'Email',
    'City',
    'Occupation',
    'Blood Group',
    'Date of Birth',
    'Address',
    'Appointed At',
    'ID Card Number',
    'Card Status'
  ]
  const bodyRows = slots.map(slot => {
    if (slot.kind === 'vacant') {
      return [
        `${slot.positionLabel} (${slot.slotId})`,
        'Vacant Position',
        '—',
        'Vacant',
        '—',
        '—',
        '—',
        '—',
        '—',
        '—',
        '—',
        '—',
        '—',
        '—'
      ]
    }
    const t = slot.trustee
    return [
      `${slot.positionLabel} (${t.id})`,
      t.fullName,
      t.designation || '—',
      t.status,
      t.mobile || '—',
      t.email || '—',
      t.city || '—',
      t.occupation || '—',
      t.bloodGroup || '—',
      t.dateOfBirth || '—',
      t.address || '—',
      t.appointedAt || '—',
      t.card?.membershipNumber || 'Not issued',
      t.card ? t.card.cardStatus.toUpperCase() : '—'
    ]
  })
  const table = `<table><thead><tr>${headings.map(value => `<th>${escapeHtml(value)}</th>`).join('')}</tr></thead><tbody>${bodyRows.map(row => `<tr>${row.map(value => `<td>${escapeHtml(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Anbinum Trust – Trustee Board Records</title><style>@page{size:A4 landscape;margin:10mm}body{font:10px Arial,sans-serif;color:#172f52;margin:16px}h1{font:22px Georgia,serif;margin:0 0 6px}p{margin:0 0 14px;color:#526071;font-size:10px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #c8ced3;padding:5px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere;font-size:9px}th{background:#e9edf0;font-size:8px;text-transform:uppercase;letter-spacing:.03em}tr{break-inside:avoid}thead{display:table-header-group}.print{margin:16px 0 0;padding:9px 15px;background:#172f52;color:#fff;border:0;cursor:pointer;font-size:11px;font-weight:bold}@media print{.print{display:none}}</style></head><body><h1>Anbinum Trust – Trustee Board &amp; ID Cards</h1><p>${slots.filter(s => s.kind === 'trustee').length} trustees · ${slots.filter(s => s.kind === 'vacant').length} vacant positions · Downloaded ${escapeHtml(new Date().toLocaleString())}</p>${table}<button class="print">Save as PDF / Print</button></body></html>`)
  popup.document.close()
  popup.document.querySelector('.print')?.addEventListener('click', () => popup.print())
}

function buildEditFormState(trustee: TrusteeRecord): EditFormState {
  return {
    fullName: trustee.fullName,
    designation: trustee.designation,
    email: trustee.email,
    mobile: trustee.mobile,
    city: trustee.city,
    occupation: trustee.occupation,
    address: trustee.address,
    bloodGroup: trustee.bloodGroup,
    dateOfBirth: trustee.dateOfBirth,
    appointedAt: trustee.appointedAt ? trustee.appointedAt.slice(0, 10) : '',
    photoUrl: trustee.photoUrl,
    status: trustee.status || 'Active'
  }
}

export function AdminTrusteeManagement({ embedded = false }: { embedded?: boolean }) {
  const [trustees, setTrustees] = useState<TrusteeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'other'>('all')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [selectedCard, setSelectedCard] = useState<{ card: IdCard; isNew: boolean } | null>(null)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<EditFormState | null>(null)
  const [editError, setEditError] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({})

  async function loadTrusteesData() {
    setLoading(true)
    setError('')
    try {
      const list = await listTrustees()
      setTrustees(list)
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Unable to fetch trustees from database.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadTrusteesData()
  }, [])

  const orderedSlots = useMemo(() => buildOrderedSlots(trustees), [trustees])
  const vacantCount = useMemo(() => orderedSlots.filter(slot => slot.kind === 'vacant').length, [orderedSlots])
  const issuedCardsCount = useMemo(() => trustees.filter(item => Boolean(item.card)).length, [trustees])
  const activeCount = useMemo(
    () => trustees.filter(item => item.status.trim().toLowerCase() === 'active').length,
    [trustees]
  )

  const filteredSlots = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orderedSlots.filter(slot => {
      if (slot.kind === 'vacant') {
        if (statusFilter !== 'all') return false
        if (!q) return true
        return slot.slotId.includes(q) || slot.positionLabel.includes(q) || 'vacant'.includes(q)
      }
      const t = slot.trustee
      const isActive = t.status.trim().toLowerCase() === 'active'
      if (statusFilter === 'active' && !isActive) return false
      if (statusFilter === 'other' && isActive) return false
      if (!q) return true
      return [
        t.id,
        slot.positionLabel,
        t.fullName,
        t.designation,
        t.email,
        t.mobile,
        t.city,
        t.occupation,
        t.address,
        t.bloodGroup,
        t.card?.membershipNumber || ''
      ].some(field => field.toLowerCase().includes(q))
    })
  }, [orderedSlots, search, statusFilter])

  const viewingTrustee = trustees.find(item => item.id === viewingId) || null
  const editingTrustee = trustees.find(item => item.id === editingId) || null

  const openEditModal = (trustee: TrusteeRecord) => {
    setViewingId(null)
    setEditingId(trustee.id)
    setEditForm(buildEditFormState(trustee))
    setEditError('')
  }

  const handleIssueTrusteeCard = async (trustee: TrusteeRecord) => {
    if (busyId) return
    if (trustee.card) {
      setSelectedCard({ card: trustee.card, isNew: false })
      setViewingId(null)
      return
    }
    if (!trustee.eligible) {
      setError('Only active/approved trustees can be issued an official ID card.')
      return
    }
    if (!window.confirm(`Issue official ID card for Trustee ${trustee.fullName} (${trustee.designation || 'Trustee'})? This will generate the next ACT-YYMM-TNNN number and QR code.`)) {
      return
    }
    setBusyId(trustee.id)
    setError('')
    setFeedback('')
    try {
      const result = await issueIdCard('TRUSTEE', trustee.id)
      setSelectedCard({ card: result.card, isNew: true })
      setFeedback(result.message)
      setViewingId(null)
      await loadTrusteesData()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not issue trustee ID card.')
    } finally {
      setBusyId(null)
    }
  }

  const handleToggleCardStatus = async (card: IdCard) => {
    if (busyId) return
    const nextIsRevoked = card.cardStatus.toLowerCase() === 'active'
    const actionWord = nextIsRevoked ? 'revoke' : 'reactivate'
    if (!window.confirm(`Are you sure you want to ${actionWord} ID card ${card.membershipNumber} for ${card.personName}?`)) return
    setBusyId(card.id)
    setError('')
    setFeedback('')
    try {
      const result = await updateIdCardStatus(card.id, {
        cardStatus: nextIsRevoked ? 'revoked' : 'active',
        membershipStatus: nextIsRevoked ? 'suspended' : 'active'
      })
      setSelectedCard({ card: result.card, isNew: false })
      setFeedback(result.message)
      await loadTrusteesData()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not update trustee ID card status.')
    } finally {
      setBusyId(null)
    }
  }

  const handlePhotoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !editingTrustee || uploadingPhoto) return

    const fileType = file.type === 'image/jpg' ? 'image/jpeg' : file.type
    if (!ACCEPTED_PHOTO_TYPES.has(fileType)) {
      setEditError('Please choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setEditError('Trustee profile photo must be 5 MB or smaller.')
      return
    }

    setUploadingPhoto(true)
    setEditError('')
    try {
      const result = await uploadTrusteePhoto(editingTrustee.id, file)
      setTrustees(current => current.map(item => (item.id === editingTrustee.id ? result.trustee : item)))
      setEditForm(current => (current ? { ...current, photoUrl: result.photoUrl } : current))
      setBrokenPhotos(current => ({ ...current, [editingTrustee.id]: false }))
      if (selectedCard?.card.personId === editingTrustee.id && result.trustee.card) {
        setSelectedCard({ card: result.trustee.card, isNew: false })
      }
      setFeedback(result.message)
    } catch (issue) {
      setEditError(issue instanceof Error ? issue.message : 'Unable to upload trustee photo.')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleSaveEdit = async (event: FormEvent) => {
    event.preventDefault()
    if (!editingTrustee || !editForm || savingEdit) return
    const trimmedName = editForm.fullName.trim()
    if (!trimmedName) {
      setEditError('Full name is required.')
      return
    }
    if (editForm.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email.trim())) {
      setEditError('Enter a valid email address or leave email blank.')
      return
    }
    if (editForm.dateOfBirth.trim() && editForm.dateOfBirth.trim() > new Date().toISOString().slice(0, 10)) {
      setEditError('Date of birth cannot be in the future.')
      return
    }

    setSavingEdit(true)
    setEditError('')
    setError('')
    setFeedback('')
    try {
      const result = await updateTrustee(editingTrustee.id, {
        fullName: trimmedName,
        designation: editForm.designation.trim(),
        email: editForm.email.trim(),
        mobile: editForm.mobile.trim(),
        city: editForm.city.trim(),
        occupation: editForm.occupation.trim(),
        address: editForm.address.trim(),
        bloodGroup: editForm.bloodGroup.trim(),
        dateOfBirth: editForm.dateOfBirth.trim(),
        appointedAt: editForm.appointedAt.trim() || null,
        photoUrl: editForm.photoUrl.trim(),
        status: editForm.status
      })
      setTrustees(current => current.map(item => (item.id === editingTrustee.id ? result.trustee : item)))
      setBrokenPhotos(current => ({ ...current, [editingTrustee.id]: false }))
      if (selectedCard?.card.personId === editingTrustee.id) {
        setSelectedCard(result.trustee.card ? { card: result.trustee.card, isNew: false } : null)
      }
      setFeedback(result.message)
      setEditingId(null)
      setEditForm(null)
    } catch (issue) {
      setEditError(issue instanceof Error ? issue.message : 'Unable to save trustee details.')
    } finally {
      setSavingEdit(false)
    }
  }

  return (
    <section className={embedded ? 'admin-trustees-embedded' : 'admin-memberships'} aria-labelledby={embedded ? undefined : 'admin-trustees-title'}>
      {!embedded && (
        <div className="admin-page-title-row">
          <div className="admin-page-heading">
            <div className="eyebrow"><span/> TRUST BOARD &amp; CREDENTIALS</div>
            <h1 id="admin-trustees-title">Trustee Management</h1>
            <p>View trustee board positions, update trustee details, and issue official ACT trustee ID cards.</p>
          </div>
          <div className="admin-data-actions">
            <button
              type="button"
              className="button button-outline"
              disabled={loading || orderedSlots.length === 0}
              onClick={() => {
                setError('')
                try {
                  exportTrusteesPdf(filteredSlots)
                } catch (issue) {
                  setError(issue instanceof Error ? issue.message : 'Could not export PDF.')
                }
              }}
            >
              <Download size={15}/>Export PDF
            </button>
          </div>
        </div>
      )}

      <div className="admin-summary">
        <div><strong>{loading ? '—' : orderedSlots.length}</strong><span>Board Positions</span></div>
        <div><strong>{loading ? '—' : activeCount}</strong><span>Active Trustees</span></div>
        <div><strong>{loading ? '—' : vacantCount}</strong><span>Vacant Slots</span></div>
        <div><strong>{loading ? '—' : issuedCardsCount}</strong><span>ID Cards Issued</span></div>
      </div>

      <div className="admin-idcard-filters">
        <div className="admin-idcard-controls admin-trustee-controls">
          <label className="admin-volunteer-search admin-idcard-search">
            <span className="sr-only">Search trustees by name, designation, ID, city, or card number</span>
            <Search size={15}/>
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search trustee name, ID, designation, mobile, city or ACT number"
            />
          </label>
          <select
            aria-label="Filter trustees by status"
            className="admin-idcard-select"
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value as 'all' | 'active' | 'other')}
          >
            <option value="all">All Board Positions</option>
            <option value="active">Active Trustees Only</option>
            <option value="other">Other Statuses</option>
          </select>
          {embedded && (
            <button
              type="button"
              className="button button-outline admin-volunteer-clear"
              disabled={loading || orderedSlots.length === 0}
              onClick={() => {
                setError('')
                try {
                  exportTrusteesPdf(filteredSlots)
                } catch (issue) {
                  setError(issue instanceof Error ? issue.message : 'Could not export PDF.')
                }
              }}
            >
              <Download size={14}/>Export PDF
            </button>
          )}
        </div>
      </div>

      {feedback && <p className="admin-feedback" role="status">{feedback}</p>}
      {error && <p className="admin-error-banner" role="alert">{error}</p>}

      {selectedCard && (
        <IdCardPanel
          card={selectedCard.card}
          isNew={selectedCard.isNew}
          busy={busyId === selectedCard.card.id}
          onToggleStatus={handleToggleCardStatus}
          onClose={() => setSelectedCard(null)}
        />
      )}

      {loading ? (
        <div className="admin-empty"><Clock3 size={24}/><p>Loading trustees from database…</p></div>
      ) : filteredSlots.length ? (
        <div className="application-list">
          {filteredSlots.map(slot => {
            if (slot.kind === 'vacant') {
              return (
                <article className="application-card admin-trustee-vacant" key={slot.slotId} aria-label={`Position ${slot.positionLabel} vacant`}>
                  <div className="application-person">
                    <div className="member-avatar admin-trustee-vacant-avatar">{slot.positionLabel}</div>
                    <div>
                      <h2>Position {slot.positionLabel} · Vacant</h2>
                      <p>{slot.slotId} · Open board position (preserved in sequence)</p>
                    </div>
                    <span className="status-pill admin-trustee-vacant-pill">VACANT</span>
                  </div>
                </article>
              )
            }

            const trustee = slot.trustee
            const isActiveStatus = trustee.status.trim().toLowerCase() === 'active'
            return (
              <article className="application-card" key={trustee.id}>
                <div className="application-person">
                  {trustee.photoUrl && !brokenPhotos[trustee.id] ? (
                    <img
                      className="member-avatar"
                      src={trustee.photoUrl}
                      alt={`${trustee.fullName} photo`}
                      onError={() => setBrokenPhotos(c => ({ ...c, [trustee.id]: true }))}
                    />
                  ) : (
                    <div className="member-avatar">{getInitials(trustee.fullName)}</div>
                  )}
                  <div>
                    <h2>{trustee.fullName}</h2>
                    <p>
                      <strong>Position {slot.positionLabel}</strong> · {trustee.id} · {trustee.designation || 'Trustee'}
                      {trustee.card ? ` · ${trustee.card.membershipNumber}` : ''}
                    </p>
                  </div>
                  <div className="admin-trustee-badges">
                    <span className={`status-pill ${isActiveStatus ? 'status-approved' : 'status-rejected'}`}>
                      {trustee.status || 'Active'}
                    </span>
                    <span className={`status-pill ${trustee.card ? 'status-approved' : ''}`}>
                      {trustee.card ? `CARD ${trustee.card.cardStatus.toUpperCase()}` : 'NO CARD ISSUED'}
                    </span>
                  </div>
                </div>

                <dl className="application-details">
                  <div><dt>Full Name</dt><dd>{trustee.fullName}</dd></div>
                  <div><dt>Designation</dt><dd>{trustee.designation || 'Not provided'}</dd></div>
                  <div><dt>Email</dt><dd>{trustee.email ? <a href={`mailto:${trustee.email}`}>{trustee.email}</a> : 'Not provided'}</dd></div>
                  <div><dt>Mobile</dt><dd>{trustee.mobile ? <a href={`tel:${trustee.mobile}`}>{trustee.mobile}</a> : 'Not provided'}</dd></div>
                  <div><dt>City</dt><dd>{trustee.city || 'Not provided'}</dd></div>
                  <div><dt>Occupation</dt><dd>{trustee.occupation || 'Not provided'}</dd></div>
                  <div><dt>Blood Group</dt><dd>{trustee.bloodGroup || 'Not provided'}</dd></div>
                  <div><dt>Date of Birth</dt><dd>{trustee.dateOfBirth || 'Not provided'}</dd></div>
                  <div className="admin-trustee-address-cell"><dt>Address</dt><dd>{trustee.address || 'Not provided'}</dd></div>
                  <div><dt>Appointed</dt><dd>{formatDateValue(trustee.appointedAt)}</dd></div>
                  <div><dt>ID Card Number</dt><dd>{trustee.card ? <strong>{trustee.card.membershipNumber}</strong> : 'Not issued'}</dd></div>
                  <div><dt>Card Status</dt><dd>{trustee.card ? trustee.card.cardStatus.toUpperCase() : '—'}</dd></div>
                </dl>

                <div className="application-controls">
                  <div className="application-buttons">
                    <button
                      type="button"
                      className="button button-outline"
                      onClick={() => setViewingId(trustee.id)}
                    >
                      <Eye size={15}/>View Details
                    </button>
                    <button
                      type="button"
                      className="button button-outline"
                      onClick={() => openEditModal(trustee)}
                    >
                      <Pencil size={15}/>Edit Details
                    </button>
                    {trustee.card ? (
                      <button
                        type="button"
                        className="button button-dark"
                        onClick={() => setSelectedCard({ card: trustee.card!, isNew: false })}
                      >
                        <CreditCard size={15}/>View ID Card
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="button button-dark"
                        disabled={busyId === trustee.id || !trustee.eligible}
                        onClick={() => void handleIssueTrusteeCard(trustee)}
                      >
                        <ShieldCheck size={15}/>Issue ID Card
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="admin-empty">
          <CheckCircle2 size={28}/>
          <h2>No matching trustee positions</h2>
          <p>Adjust your search or status filter to view the trustee board records.</p>
        </div>
      )}

      {viewingTrustee && (
        <div className="admin-volunteer-modal-backdrop">
          <section className="admin-volunteer-modal" role="dialog" aria-modal="true" aria-labelledby="trustee-view-title">
            <button
              className="admin-volunteer-close"
              type="button"
              aria-label="Close trustee details"
              onClick={() => setViewingId(null)}
            >
              <X size={19}/>
            </button>
            <div className="eyebrow"><span/> TRUSTEE PROFILE</div>
            <div className="admin-trustee-modal-hero">
              {viewingTrustee.photoUrl && !brokenPhotos[viewingTrustee.id] ? (
                <img
                  className="admin-trustee-modal-avatar"
                  src={viewingTrustee.photoUrl}
                  alt={`${viewingTrustee.fullName} photo`}
                  onError={() => setBrokenPhotos(c => ({ ...c, [viewingTrustee.id]: true }))}
                />
              ) : (
                <div className="admin-trustee-modal-avatar admin-trustee-modal-initials">{getInitials(viewingTrustee.fullName)}</div>
              )}
              <div>
                <h3 id="trustee-view-title">{viewingTrustee.fullName}</h3>
                <p className="admin-trustee-modal-sub">{viewingTrustee.designation || 'Trustee'} · {viewingTrustee.id}</p>
              </div>
            </div>
            <div className="admin-volunteer-modal-status">
              <span>{viewingTrustee.card ? `ID Card: ${viewingTrustee.card.membershipNumber}` : 'ID Card: Not issued'}</span>
              <span className={`admin-volunteer-status ${viewingTrustee.status.toLowerCase() === 'active' ? 'status-approved' : 'status-rejected'}`}>
                {viewingTrustee.status}
              </span>
            </div>
            <dl className="admin-volunteer-details">
              <div><dt>Full Name</dt><dd>{viewingTrustee.fullName}</dd></div>
              <div><dt>Designation</dt><dd>{viewingTrustee.designation || 'Not provided'}</dd></div>
              <div><dt>Email</dt><dd>{viewingTrustee.email ? <a href={`mailto:${viewingTrustee.email}`}>{viewingTrustee.email}</a> : 'Not provided'}</dd></div>
              <div><dt>Mobile</dt><dd>{viewingTrustee.mobile ? <a href={`tel:${viewingTrustee.mobile}`}>{viewingTrustee.mobile}</a> : 'Not provided'}</dd></div>
              <div><dt>City</dt><dd>{viewingTrustee.city || 'Not provided'}</dd></div>
              <div><dt>Occupation</dt><dd>{viewingTrustee.occupation || 'Not provided'}</dd></div>
              <div><dt>Blood Group</dt><dd>{viewingTrustee.bloodGroup || 'Not provided'}</dd></div>
              <div><dt>Date of Birth</dt><dd>{viewingTrustee.dateOfBirth || 'Not provided'}</dd></div>
              <div><dt>Appointed At</dt><dd>{formatDateValue(viewingTrustee.appointedAt)}</dd></div>
              <div><dt>Status</dt><dd>{viewingTrustee.status}</dd></div>
              <div><dt>Created At</dt><dd>{formatDateValue(viewingTrustee.createdAt)}</dd></div>
              <div><dt>Last Updated</dt><dd>{formatDateValue(viewingTrustee.updatedAt)}</dd></div>
              <div className="admin-volunteer-detail-message"><dt>Address</dt><dd>{viewingTrustee.address || 'Not provided'}</dd></div>
            </dl>
            <div className="admin-volunteer-modal-actions">
              <span>Actions</span>
              <button type="button" className="button button-outline" onClick={() => openEditModal(viewingTrustee)}>
                <Pencil size={14}/>Edit Details
              </button>
              {viewingTrustee.card ? (
                <button
                  type="button"
                  className="button button-dark"
                  onClick={() => {
                    setSelectedCard({ card: viewingTrustee.card!, isNew: false })
                    setViewingId(null)
                  }}
                >
                  <CreditCard size={14}/>View ID Card
                </button>
              ) : (
                <button
                  type="button"
                  className="button button-dark"
                  disabled={busyId === viewingTrustee.id || !viewingTrustee.eligible}
                  onClick={() => void handleIssueTrusteeCard(viewingTrustee)}
                >
                  <ShieldCheck size={14}/>Issue ID Card
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {editingTrustee && editForm && (
        <div className="admin-volunteer-modal-backdrop">
          <section className="admin-volunteer-modal" role="dialog" aria-modal="true" aria-labelledby="trustee-edit-title">
            <button
              className="admin-volunteer-close"
              type="button"
              aria-label="Close edit trustee dialog"
              onClick={() => { setEditingId(null); setEditForm(null); setEditError('') }}
            >
              <X size={19}/>
            </button>
            <div className="eyebrow"><span/> EDIT TRUSTEE DETAILS</div>
            <h3 id="trustee-edit-title">{editingTrustee.fullName} ({editingTrustee.id})</h3>

            <div className="admin-trustee-photo-editor">
              {editForm.photoUrl && !brokenPhotos[editingTrustee.id] ? (
                <img
                  className="admin-trustee-modal-avatar"
                  src={editForm.photoUrl}
                  alt={`${editingTrustee.fullName} photo preview`}
                  onError={() => setBrokenPhotos(c => ({ ...c, [editingTrustee.id]: true }))}
                />
              ) : (
                <div className="admin-trustee-modal-avatar admin-trustee-modal-initials">{getInitials(editForm.fullName || editingTrustee.fullName)}</div>
              )}
              <div className="admin-trustee-photo-controls">
                <label className="button button-outline admin-trustee-upload-btn">
                  <Upload size={14}/>
                  {uploadingPhoto ? 'Uploading photo…' : 'Upload Trustee Photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingPhoto || savingEdit}
                    onChange={event => void handlePhotoUpload(event)}
                  />
                </label>
                {editForm.photoUrl && (
                  <button
                    type="button"
                    className="text-link"
                    disabled={uploadingPhoto || savingEdit}
                    onClick={() => setEditForm(current => (current ? { ...current, photoUrl: '' } : current))}
                  >
                    Clear photo
                  </button>
                )}
                <small>JPEG, PNG or WebP · Max 5 MB. Uploaded directly to Cloudflare R2.</small>
              </div>
            </div>

            {editError && <p className="admin-error-banner" role="alert">{editError}</p>}

            <form className="admin-trustee-edit-form" onSubmit={event => void handleSaveEdit(event)}>
              <label>
                Full Name *
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editForm.fullName}
                  onChange={event => setEditForm(c => (c ? { ...c, fullName: event.target.value } : c))}
                />
              </label>
              <label>
                Designation
                <input
                  type="text"
                  maxLength={120}
                  value={editForm.designation}
                  onChange={event => setEditForm(c => (c ? { ...c, designation: event.target.value } : c))}
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  maxLength={254}
                  value={editForm.email}
                  onChange={event => setEditForm(c => (c ? { ...c, email: event.target.value } : c))}
                />
              </label>
              <label>
                Mobile
                <input
                  type="tel"
                  maxLength={20}
                  value={editForm.mobile}
                  onChange={event => setEditForm(c => (c ? { ...c, mobile: event.target.value } : c))}
                />
              </label>
              <label>
                City
                <input
                  type="text"
                  maxLength={100}
                  value={editForm.city}
                  onChange={event => setEditForm(c => (c ? { ...c, city: event.target.value } : c))}
                />
              </label>
              <label>
                Occupation
                <input
                  type="text"
                  maxLength={100}
                  value={editForm.occupation}
                  onChange={event => setEditForm(c => (c ? { ...c, occupation: event.target.value } : c))}
                />
              </label>
              <label>
                Blood Group
                <select
                  value={editForm.bloodGroup}
                  onChange={event => setEditForm(c => (c ? { ...c, bloodGroup: event.target.value } : c))}
                >
                  <option value="">Not provided</option>
                  {BLOOD_GROUP_OPTIONS.map(group => <option key={group} value={group}>{group}</option>)}
                </select>
              </label>
              <label>
                Date of Birth
                <input
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  value={editForm.dateOfBirth}
                  onChange={event => setEditForm(c => (c ? { ...c, dateOfBirth: event.target.value } : c))}
                />
              </label>
              <label>
                Status
                <select
                  value={editForm.status}
                  onChange={event => setEditForm(c => (c ? { ...c, status: event.target.value } : c))}
                >
                  {TRUSTEE_STATUS_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                </select>
              </label>
              <label>
                Appointed Date
                <input
                  type="date"
                  value={editForm.appointedAt}
                  onChange={event => setEditForm(c => (c ? { ...c, appointedAt: event.target.value } : c))}
                />
              </label>
              <label className="admin-trustee-edit-full">
                Address
                <textarea
                  rows={3}
                  maxLength={500}
                  value={editForm.address}
                  onChange={event => setEditForm(c => (c ? { ...c, address: event.target.value } : c))}
                />
              </label>
              <label className="admin-trustee-edit-full">
                Photo URL
                <input
                  type="text"
                  maxLength={2048}
                  placeholder="Optional image URL (auto-filled after uploading a photo)"
                  value={editForm.photoUrl}
                  onChange={event => setEditForm(c => (c ? { ...c, photoUrl: event.target.value } : c))}
                />
              </label>
              <div className="admin-trustee-edit-actions">
                <button
                  type="button"
                  className="button button-outline"
                  disabled={savingEdit || uploadingPhoto}
                  onClick={() => { setEditingId(null); setEditForm(null); setEditError('') }}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-dark" disabled={savingEdit || uploadingPhoto}>
                  {savingEdit ? 'Saving changes…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}
