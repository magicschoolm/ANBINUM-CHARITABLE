import { apiRequest } from './api'

export type MemberStatus = 'Approved' | 'Pending Approval' | 'Rejected'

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
}

export type NewMember = Omit<Member, 'id' | 'status' | 'joinedAt' | 'publicDisplay' | 'photo'>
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
    photo: row.photo_url || '',
    status: row.status,
    publicDisplay: row.public_display === true || row.public_display === 1,
    joinedAt: row.joined_at || row.joinedAt || ''
  }
}

export async function getMembers(): Promise<Member[]> {
  const result = await apiRequest<{ applications?: ApiMember[] }>('/api/membership-applications')
  return (result.applications ?? []).map(fromApi)
}

export async function getApprovedMembers(): Promise<Member[]> {
  const result = await apiRequest<{ members?: ApiMember[] }>('/api/members/public')
  return (result.members ?? []).map(fromApi)
}

export async function addMember(input: NewMember): Promise<void> {
  await apiRequest<unknown>('/api/membership-applications', {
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
}

export async function updateMember(id: string, changes: MemberChanges): Promise<Member[]> {
  await apiRequest(`/api/membership-applications/${encodeURIComponent(id)}`, {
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
  await apiRequest(`/api/membership-applications/${encodeURIComponent(id)}`, { method: 'DELETE' })
  return getMembers()
}
