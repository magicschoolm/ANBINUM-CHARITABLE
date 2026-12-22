import { apiRequest } from './api'
import { fromIdCardApi, resolvePhotoUrl, type ApiIdCard, type IdCard } from './idCardService'

export type VolunteerStatus = 'Pending' | 'Approved' | 'Rejected'
export type Occupation = 'Student' | 'Working' | 'Retired'

export type Volunteer = {
  id: string
  fullName: string
  email: string
  mobile: string
  city: string
  occupation: Occupation | ''
  availability: string[]
  preferredActivities: string
  message: string
  photoUrl: string
  registeredAt: string
  status: VolunteerStatus
  card: IdCard | null
}

export type NewVolunteer = Omit<Volunteer, 'id' | 'registeredAt' | 'status' | 'photoUrl' | 'card'>

type ApiVolunteer = {
  id?: number | string
  volunteer_id?: number | string
  volunteerId?: number | string
  full_name: string
  email: string
  mobile?: string | number | null
  mobile_number?: string | number | null
  mobileNumber?: string | number | null
  phone_number?: string | number | null
  phone?: string | number | null
  city: string | null
  occupation?: Occupation | null
  availability: string | string[] | null
  preferred_activities?: string | null
  message?: string | null
  registered_at?: string
  registration_date?: string
  photo_url?: string | null
  status: VolunteerStatus
  card?: ApiIdCard | null
}

function parseAvailability(value: ApiVolunteer['availability']): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string')
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    // The Worker may return a comma-separated availability string.
  }
  return value.split(',').map(item => item.trim()).filter(Boolean)
}

function fromApi(row: ApiVolunteer): Volunteer {
  return {
    id: String(row.id ?? row.volunteer_id ?? row.volunteerId ?? ''),
    fullName: row.full_name,
    email: row.email,
    mobile: String(row.mobile_number ?? row.mobile ?? row.mobileNumber ?? row.phone_number ?? row.phone ?? ''),
    city: row.city || '',
    occupation: row.occupation || '',
    availability: parseAvailability(row.availability),
    preferredActivities: row.preferred_activities || '',
    message: row.message || '',
    photoUrl: resolvePhotoUrl(row.photo_url),
    registeredAt: row.registration_date ?? row.registered_at ?? '',
    status: row.status,
    card: fromIdCardApi(row.card)
  }
}

export async function getVolunteers(): Promise<Volunteer[]> {
  const result = await apiRequest<{ volunteers?: ApiVolunteer[] }>('/volunteers')
  return (result.volunteers ?? []).map(fromApi)
}

export async function getPublicVolunteerCount(): Promise<number> {
  const result = await apiRequest<{ total?: number }>('/volunteers/count')
  if (!Number.isInteger(result.total) || (result.total ?? -1) < 0) {
    throw new Error('The volunteer count response was invalid.')
  }
  return result.total as number
}

export async function addVolunteer(input: NewVolunteer): Promise<Volunteer> {
  const result = await apiRequest<{ volunteer?: ApiVolunteer; volunteerId?: number | string }>('/volunteers', {
    method: 'POST',
    body: JSON.stringify({
      full_name: input.fullName,
      email: input.email,
      mobile_number: input.mobile,
      city: input.city,
      occupation: input.occupation,
      availability: input.availability,
      preferred_activities: input.preferredActivities,
      message: input.message
    })
  })
  if (result.volunteer) return fromApi(result.volunteer)
  if (result.volunteerId !== undefined) {
    return {
      id: String(result.volunteerId),
      ...input,
      photoUrl: '',
      registeredAt: new Date().toISOString(),
      status: 'Pending',
      card: null
    }
  }
  throw new Error('The application was submitted, but the API returned no volunteer record.')
}

export async function updateVolunteer(id: string, changes: Partial<Omit<Volunteer, 'id'>>): Promise<Volunteer[]> {
  await apiRequest(`/volunteers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      ...(changes.status !== undefined ? { status: changes.status } : {}),
      ...(changes.fullName !== undefined ? { full_name: changes.fullName } : {}),
      ...(changes.email !== undefined ? { email: changes.email } : {}),
      ...(changes.mobile !== undefined ? { mobile_number: changes.mobile } : {}),
      ...(changes.city !== undefined ? { city: changes.city } : {}),
      ...(changes.occupation !== undefined ? { occupation: changes.occupation } : {}),
      ...(changes.availability !== undefined ? { availability: changes.availability } : {}),
      ...(changes.preferredActivities !== undefined ? { preferred_activities: changes.preferredActivities } : {}),
      ...(changes.message !== undefined ? { message: changes.message } : {})
    })
  })
  return getVolunteers()
}

export async function deleteVolunteer(id: string): Promise<Volunteer[]> {
  if (!id.trim()) throw new Error('This volunteer record has no ID. Refresh the volunteer list and try again.')
  await apiRequest(`/volunteers/${encodeURIComponent(id)}`, { method: 'DELETE' })
  return getVolunteers()
}
