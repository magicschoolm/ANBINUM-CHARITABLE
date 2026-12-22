import QRCode from 'qrcode'
import { API_BASE_URL, apiRequest } from './api'

export type PersonType = 'TRUSTEE' | 'MEMBER' | 'VOLUNTEER'

export type IdCard = {
  id: string
  personId: string
  personType: PersonType
  membershipNumber: string
  memberSlug: string
  personName: string
  photoUrl: string
  membershipCategory: string
  designation?: string
  memberSince: string
  cardIssueDate: string
  validUntil: string | null
  membershipStatus: string
  cardStatus: string
  verificationUrl: string
  createdAt: string
  updatedAt: string
}

export type ApiIdCard = {
  id: string
  person_id: string
  person_type: PersonType
  membership_number: string
  member_slug: string
  person_name: string
  photo_url?: string | null
  membership_category: string
  designation?: string | null
  member_since: string
  card_issue_date: string
  valid_until: string | null
  membership_status: string
  card_status: string
  verification_url: string
  created_at?: string
  updated_at?: string
}

export type TrusteeRecord = {
  id: string
  position: number | null
  fullName: string
  designation: string
  email: string
  mobile: string
  city: string
  occupation: string
  address: string
  bloodGroup: string
  dateOfBirth: string
  photoUrl: string
  status: string
  appointedAt: string | null
  createdAt: string
  updatedAt: string
  memberSince: string
  validUntil: string | null
  eligible: boolean
  card: IdCard | null
}

export type TrusteeUpdateInput = Partial<{
  fullName: string
  designation: string
  email: string
  mobile: string
  city: string
  occupation: string
  address: string
  bloodGroup: string
  dateOfBirth: string
  appointedAt: string | null
  photoUrl: string
  status: string
}>

type ApiTrusteeRecord = {
  id: string
  position?: number | null
  full_name: string
  designation?: string | null
  email?: string | null
  mobile?: string | null
  city?: string | null
  occupation?: string | null
  address?: string | null
  blood_group?: string | null
  date_of_birth?: string | null
  photo_url?: string | null
  status?: string | null
  appointed_at?: string | null
  created_at?: string | null
  updated_at?: string | null
  member_since?: string | null
  valid_until?: string | null
  eligible?: boolean
  card?: ApiIdCard | null
}

export type VerifiedIdCard = {
  valid: boolean
  verifiedAt: string
  member: {
    personType: PersonType
    fullName: string
    photoUrl: string
    membershipNumber: string
    memberSlug: string
    membershipCategory: string
    designation?: string
    memberSince: string
    cardIssueDate: string
    validUntil: string | null
    membershipStatus: string
    cardStatus: string
    verificationUrl: string
  }
}

export function resolvePhotoUrl(value?: string | null): string {
  const raw = (value || '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  const key = raw.replace(/^\/+/, '')
  return `${API_BASE_URL}/member-images/${key}`
}

export function fromIdCardApi(card?: ApiIdCard | null): IdCard | null {
  if (!card) return null
  return {
    id: String(card.id),
    personId: String(card.person_id),
    personType: (String(card.person_type).toUpperCase() as PersonType) || 'MEMBER',
    membershipNumber: card.membership_number,
    memberSlug: card.member_slug,
    personName: card.person_name || '',
    photoUrl: resolvePhotoUrl(card.photo_url),
    membershipCategory: card.membership_category,
    designation: card.designation ? String(card.designation).trim() : '',
    memberSince: card.member_since,
    cardIssueDate: card.card_issue_date,
    validUntil: card.valid_until || null,
    membershipStatus: card.membership_status,
    cardStatus: card.card_status,
    verificationUrl: card.verification_url,
    createdAt: card.created_at || '',
    updatedAt: card.updated_at || ''
  }
}

export function fromTrusteeApi(row: ApiTrusteeRecord): TrusteeRecord {
  return {
    id: String(row.id),
    position: typeof row.position === 'number' ? row.position : null,
    fullName: row.full_name || '',
    designation: row.designation || '',
    email: row.email || '',
    mobile: row.mobile || '',
    city: row.city || '',
    occupation: row.occupation || '',
    address: row.address || '',
    bloodGroup: row.blood_group || '',
    dateOfBirth: row.date_of_birth || '',
    photoUrl: resolvePhotoUrl(row.photo_url),
    status: row.status || 'Active',
    appointedAt: row.appointed_at || null,
    createdAt: row.created_at || '',
    updatedAt: row.updated_at || '',
    memberSince: row.member_since || '',
    validUntil: row.valid_until || null,
    eligible: row.eligible !== false,
    card: fromIdCardApi(row.card)
  }
}

export async function generateQrPng(verificationUrl: string): Promise<string> {
  return QRCode.toDataURL(verificationUrl, {
    margin: 2,
    width: 512,
    color: { dark: '#142c4e', light: '#ffffff' },
    errorCorrectionLevel: 'M'
  })
}

export function downloadDataUrl(href: string, filename: string) {
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export async function issueIdCard(personType: PersonType, personId: string): Promise<{ card: IdCard; message: string }> {
  const result = await apiRequest<{ message?: string; card?: ApiIdCard | null }>('/id-cards/issue', {
    method: 'POST',
    body: JSON.stringify({ person_type: personType, person_id: personId })
  })
  const card = fromIdCardApi(result.card)
  if (!card) throw new Error('ID card issued, but the server returned no card record.')
  return { card, message: result.message || `ID card ${card.membershipNumber} issued.` }
}

export async function listIdCards(filters: { personType?: PersonType | ''; status?: 'active' | 'revoked' | 'all' | ''; search?: string } = {}): Promise<IdCard[]> {
  const params = new URLSearchParams()
  if (filters.personType) params.set('person_type', filters.personType)
  if (filters.status && filters.status !== 'all') params.set('status', filters.status)
  if (filters.search?.trim()) params.set('search', filters.search.trim())
  const qs = params.toString()
  const result = await apiRequest<{ cards?: ApiIdCard[] }>(`/id-cards${qs ? `?${qs}` : ''}`)
  return (result.cards ?? []).map(row => fromIdCardApi(row)!).filter(Boolean)
}

export async function updateIdCardStatus(
  id: string,
  changes: { cardStatus?: string; membershipStatus?: string }
): Promise<{ card: IdCard; message: string }> {
  const result = await apiRequest<{ message?: string; card?: ApiIdCard | null }>(`/id-cards/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      ...(changes.cardStatus !== undefined ? { card_status: changes.cardStatus } : {}),
      ...(changes.membershipStatus !== undefined ? { membership_status: changes.membershipStatus } : {})
    })
  })
  const card = fromIdCardApi(result.card)
  if (!card) throw new Error('Card status updated, but no card record was returned.')
  return { card, message: result.message || 'ID card updated.' }
}

export async function listTrustees(): Promise<TrusteeRecord[]> {
  const result = await apiRequest<{ trustees?: ApiTrusteeRecord[] }>('/trustees')
  return (result.trustees ?? []).map(fromTrusteeApi)
}

export async function updateTrustee(id: string, changes: TrusteeUpdateInput): Promise<{ trustee: TrusteeRecord; message: string }> {
  const payload: Record<string, unknown> = {}
  if (changes.fullName !== undefined) payload.full_name = changes.fullName
  if (changes.designation !== undefined) payload.designation = changes.designation
  if (changes.email !== undefined) payload.email = changes.email
  if (changes.mobile !== undefined) payload.mobile = changes.mobile
  if (changes.city !== undefined) payload.city = changes.city
  if (changes.occupation !== undefined) payload.occupation = changes.occupation
  if (changes.address !== undefined) payload.address = changes.address
  if (changes.bloodGroup !== undefined) payload.blood_group = changes.bloodGroup
  if (changes.dateOfBirth !== undefined) payload.date_of_birth = changes.dateOfBirth
  if (changes.appointedAt !== undefined) payload.appointed_at = changes.appointedAt
  if (changes.photoUrl !== undefined) payload.photo_url = changes.photoUrl
  if (changes.status !== undefined) payload.status = changes.status

  const result = await apiRequest<{ message?: string; trustee?: ApiTrusteeRecord | null }>(`/trustees/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  })
  if (!result.trustee) throw new Error('Trustee updated, but no record was returned.')
  return {
    trustee: fromTrusteeApi(result.trustee),
    message: result.message || 'Trustee details updated.'
  }
}

export async function uploadTrusteePhoto(id: string, file: File): Promise<{ trustee: TrusteeRecord; photoUrl: string; message: string }> {
  const form = new FormData()
  form.append('file', file, file.name)
  const result = await apiRequest<{ message?: string; photo_url?: string; url?: string; key?: string; trustee?: ApiTrusteeRecord | null }>(`/trustees/${encodeURIComponent(id)}/photo`, {
    method: 'POST',
    body: form
  })
  if (!result.trustee) throw new Error('Trustee photo uploaded, but no updated record was returned.')
  return {
    trustee: fromTrusteeApi(result.trustee),
    photoUrl: resolvePhotoUrl(result.photo_url || result.url || result.key || result.trustee.photo_url),
    message: result.message || 'Trustee photo uploaded.'
  }
}

export async function verifyIdCard(slug: string): Promise<VerifiedIdCard> {
  const result = await apiRequest<{
    valid: boolean
    verified_at: string
    member: {
      person_type?: PersonType
      full_name: string
      photo_url?: string | null
      membership_number: string
      member_slug: string
      membership_category: string
      designation?: string | null
      member_since: string
      card_issue_date: string
      valid_until: string | null
      membership_status: string
      card_status: string
      verification_url: string
    }
  }>(`/members/verify/${encodeURIComponent(slug)}`)

  return {
    valid: Boolean(result.valid),
    verifiedAt: result.verified_at || new Date().toISOString(),
    member: {
      personType: (String(result.member.person_type || 'MEMBER').toUpperCase() as PersonType),
      fullName: result.member.full_name,
      photoUrl: resolvePhotoUrl(result.member.photo_url),
      membershipNumber: result.member.membership_number,
      memberSlug: result.member.member_slug,
      membershipCategory: result.member.membership_category,
      designation: result.member.designation ? String(result.member.designation).trim() : '',
      memberSince: result.member.member_since,
      cardIssueDate: result.member.card_issue_date,
      validUntil: result.member.valid_until || null,
      membershipStatus: result.member.membership_status,
      cardStatus: result.member.card_status,
      verificationUrl: result.member.verification_url
    }
  }
}
