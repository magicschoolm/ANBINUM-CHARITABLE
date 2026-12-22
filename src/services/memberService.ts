import { API_BASE_URL, apiRequest } from './api'
import { fromIdCardApi, resolvePhotoUrl, type ApiIdCard, type IdCard } from './idCardService'

export type MemberStatus = 'Approved' | 'Pending Approval' | 'Rejected'
export type MembershipCard = IdCard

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
  card: IdCard | null
}

export type NewMember = Omit<Member, 'id' | 'status' | 'joinedAt' | 'updatedAt' | 'publicDisplay' | 'photo' | 'card'>
export type MemberChanges = Partial<Pick<Member, 'name' | 'email' | 'mobile' | 'age' | 'city' | 'occupation' | 'photo' | 'status' | 'publicDisplay'>>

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
  card?: ApiIdCard | null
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
    card: fromIdCardApi(row.card)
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

export async function approveMember(id: string): Promise<{ members: Member[]; message: string }> {
  const result = await apiRequest<{ message?: string }>(`/membership-applications/${encodeURIComponent(id)}/approve`, {
    method: 'POST'
  })
  const members = await getMembers()
  return {
    members,
    message: result.message || 'Application approved.'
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
