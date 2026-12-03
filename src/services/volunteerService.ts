import { apiRequest } from './api'

export type VolunteerStatus = 'Pending' | 'Approved' | 'Rejected'

export type Volunteer = {
  id: string
  fullName: string
  email: string
  mobile: string
  city: string
  availability: string[]
  preferredActivities: string
  message: string
  registeredAt: string
  status: VolunteerStatus
}

export type NewVolunteer = Omit<Volunteer, 'id' | 'registeredAt' | 'status'>

type ApiVolunteer = {
  volunteer_id: number | string
  full_name: string
  email: string
  mobile_number: string
  city: string | null
  availability: string | string[] | null
  preferred_activities?: string | null
  message?: string | null
  registration_date: string
  status: VolunteerStatus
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
    id: String(row.volunteer_id),
    fullName: row.full_name,
    email: row.email,
    mobile: row.mobile_number,
    city: row.city || '',
    availability: parseAvailability(row.availability),
    preferredActivities: row.preferred_activities || '',
    message: row.message || '',
    registeredAt: row.registration_date,
    status: row.status
  }
}

export async function getVolunteers(): Promise<Volunteer[]> {
  const result = await apiRequest<{ volunteers?: ApiVolunteer[] }>('/api/volunteers')
  return (result.volunteers ?? []).map(fromApi)
}

export async function addVolunteer(input: NewVolunteer): Promise<Volunteer> {
  const result = await apiRequest<{ volunteer?: ApiVolunteer; volunteerId?: number | string }>('/api/volunteers', {
    method: 'POST',
    body: JSON.stringify({
      full_name: input.fullName,
      email: input.email,
      mobile_number: input.mobile,
      city: input.city,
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
      registeredAt: new Date().toISOString(),
      status: 'Pending'
    }
  }
  throw new Error('The application was submitted, but the API returned no volunteer record.')
}

export async function updateVolunteer(id: string, changes: Partial<Omit<Volunteer, 'id'>>): Promise<Volunteer[]> {
  await apiRequest(`/api/volunteers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      ...(changes.status !== undefined ? { status: changes.status } : {}),
      ...(changes.fullName !== undefined ? { full_name: changes.fullName } : {}),
      ...(changes.email !== undefined ? { email: changes.email } : {}),
      ...(changes.mobile !== undefined ? { mobile_number: changes.mobile } : {}),
      ...(changes.city !== undefined ? { city: changes.city } : {}),
      ...(changes.availability !== undefined ? { availability: changes.availability } : {}),
      ...(changes.preferredActivities !== undefined ? { preferred_activities: changes.preferredActivities } : {}),
      ...(changes.message !== undefined ? { message: changes.message } : {})
    })
  })
  return getVolunteers()
}

export async function deleteVolunteer(id: string): Promise<Volunteer[]> {
  await apiRequest(`/api/volunteers/${encodeURIComponent(id)}`, { method: 'DELETE' })
  return getVolunteers()
}
