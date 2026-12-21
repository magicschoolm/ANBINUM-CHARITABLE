import { API_BASE_URL, apiRequest } from './api'

export type MemberStatus = 'Approved' | 'Pending Approval' | 'Rejected'

export type MembershipCard = {
  id: string
  applicationId: string
  membershipNumber: string
  memberSlug: string
  membershipCategory: string
  memberSince: string
  cardIssueDate: string
  validUntil: string | null
  membershipStatus: string
  cardStatus: string
  verificationUrl: string
  createdAt: string
  updatedAt: string
}

export type VerifiedMembershipCard = {
  valid: boolean
  verifiedAt: string
  member: {
    fullName: string
    photoUrl: string
    membershipNumber: string
    memberSlug: string
    membershipCategory: string
    memberSince: string
    cardIssueDate: string
    validUntil: string | null
    membershipStatus: string
    cardStatus: string
    verificationUrl: string
  }
}

export type Member = {
  id: string
  name: string
  email: string
  mobile: string
  age: number
  city: string
  occupation: 'Student' | 'Working' | 'Retired' | ''
  photo: string
  status: MemberStatus
  publicDisplay: boolean
  joinedAt: string
  updatedAt: string
  card: MembershipCard | null
}

export type NewMember = Omit<Member, 'id' | 'status' | 'joinedAt' | 'updatedAt' | 'publicDisplay' | 'photo' | 'card'>
export type MemberChanges = Partial<Pick<Member, 'name' | 'email' | 'mobile' | 'age' | 'city' | 'occupation' | 'photo' | 'status' | 'publicDisplay'>>

type ApiMembershipCard = {
  id: string
  application_id: string
  membership_number: string
  member_slug: string
  membership_category: string
  member_since: string
  card_issue_date: string
  valid_until: string | null
  membership_status: string
  card_status: string
  verification_url: string
  created_at: string
  updated_at: string
}

type ApiMember = {
  id: string | number
  name: string
  email: string
  mobile: string
  age: number
  city: string | null
  occupation?: 'Student' | 'Working' | 'Retired' | null
  photo_url?: string | null
  status: MemberStatus
  public_display?: boolean | 0 | 1
  joined_at?: string
  joinedAt?: string
  updated_at?: string
  card?: ApiMembershipCard | null
}

function fromCardApi(card?: ApiMembershipCard | null): MembershipCard | null {
  if (!card) return null
  return {
    id: String(card.id),
    applicationId: String(card.application_id),
    membershipNumber: card.membership_number,
    memberSlug: card.member_slug,
    membershipCategory: card.membership_category,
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

function resolvePhotoUrl(value?: string | null): string {
  const raw = (value || '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  const key = raw.replace(/^\/+/, '')
  return `${API_BASE_URL}/member-images/${key}`
}

function fromApi(row: ApiMember): Member {
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    mobile: row.mobile,
    age: Number(row.age),
    city: row.city || '',
    occupation: row.occupation || '',
    photo: resolvePhotoUrl(row.photo_url),
    status: row.status,
    publicDisplay: row.public_display === true || row.public_display === 1,
    joinedAt: row.joined_at || row.joinedAt || '',
    updatedAt: row.updated_at || '',
    card: fromCardApi(row.card)
  }
}

export async function getMembers(): Promise<Member[]> {
  const result = await apiRequest<{ applications?: ApiMember[] }>('/membership-applications')
  return (result.applications ?? []).map(fromApi)
}

export async function getApprovedMembers(): Promise<Member[]> {
  const result = await apiRequest<{ members?: ApiMember[] }>('/members/public')
  return (result.members ?? []).map(fromApi)
}

export type CreatedMember = {
  applicationId: string
  uploadToken?: string
}

export async function addMember(input: NewMember): Promise<CreatedMember> {
  const result = await apiRequest<{ application_id?: string; upload_token?: string }>('/membership-applications', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name,
      email: input.email,
      mobile: input.mobile,
      age: input.age,
      city: input.city,
      occupation: input.occupation,
    })
  })
  return {
    applicationId: String(result.application_id || ''),
    uploadToken: result.upload_token
  }
}

export function uploadMemberPhoto(
  applicationId: string,
  file: File,
  uploadToken?: string,
  onProgress?: (percent: number) => void
): Promise<{ key: string; photoUrl: string }> {
  return new Promise((resolve, reject) => {
    const form = new FormData()
    form.append('file', file, file.name)
    if (uploadToken) form.append('upload_token', uploadToken)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE_URL}/membership-applications/${encodeURIComponent(applicationId)}/photo`)
    xhr.withCredentials = true
    if (uploadToken) xhr.setRequestHeader('X-Upload-Token', uploadToken)

    xhr.upload.onprogress = event => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
      }
    }

    xhr.onerror = () => {
      reject(new Error('Could not connect to the Anbinum API while uploading your photo. Please try again.'))
    }

    xhr.onload = () => {
      let data: { message?: string; key?: string; photo_url?: string; url?: string } = {}
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) as typeof data : {}
      } catch {
        data = { message: xhr.responseText }
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        if (onProgress) onProgress(100)
        resolve({
          key: data.key || '',
          photoUrl: resolvePhotoUrl(data.photo_url || data.url || data.key || '')
        })
      } else {
        reject(new Error(data.message || `Photo upload failed (${xhr.status}).`))
      }
    }

    xhr.send(form)
  })
}

export async function approveMember(id: string): Promise<{ members: Member[]; card: MembershipCard | null; alreadyIssued: boolean; message: string }> {
  const result = await apiRequest<{
    message?: string
    already_issued?: boolean
    card?: ApiMembershipCard | null
  }>(`/membership-applications/${encodeURIComponent(id)}/approve`, {
    method: 'POST'
  })
  const members = await getMembers()
  return {
    members,
    card: fromCardApi(result.card),
    alreadyIssued: Boolean(result.already_issued),
    message: result.message || 'Application approved.'
  }
}

export async function verifyMembershipCard(slug: string): Promise<VerifiedMembershipCard> {
  const result = await apiRequest<{
    valid: boolean
    verified_at: string
    member: {
      full_name: string
      photo_url?: string | null
      membership_number: string
      member_slug: string
      membership_category: string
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
      fullName: result.member.full_name,
      photoUrl: resolvePhotoUrl(result.member.photo_url),
      membershipNumber: result.member.membership_number,
      memberSlug: result.member.member_slug,
      membershipCategory: result.member.membership_category,
      memberSince: result.member.member_since,
      cardIssueDate: result.member.card_issue_date,
      validUntil: result.member.valid_until || null,
      membershipStatus: result.member.membership_status,
      cardStatus: result.member.card_status,
      verificationUrl: result.member.verification_url
    }
  }
}

export async function updateMember(id: string, changes: MemberChanges): Promise<Member[]> {
  await apiRequest(`/membership-applications/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      ...(changes.name !== undefined ? { name: changes.name } : {}),
      ...(changes.email !== undefined ? { email: changes.email } : {}),
      ...(changes.mobile !== undefined ? { mobile: changes.mobile } : {}),
      ...(changes.age !== undefined ? { age: changes.age } : {}),
      ...(changes.city !== undefined ? { city: changes.city } : {}),
      ...(changes.occupation !== undefined ? { occupation: changes.occupation } : {}),
      ...(changes.photo !== undefined ? { photo_url: changes.photo } : {}),
      ...(changes.status !== undefined ? { status: changes.status } : {}),
      ...(changes.publicDisplay !== undefined ? { public_display: changes.publicDisplay } : {})
    })
  })
  return getMembers()
}

export async function deleteMember(id: string): Promise<Member[]> {
  await apiRequest(`/membership-applications/${encodeURIComponent(id)}`, { method: 'DELETE' })
  return getMembers()
}
