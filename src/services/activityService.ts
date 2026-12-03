import { apiRequest } from './api'

export type ActivityImage = {
  id: number
  imageUrl: string
  position: number
}

export type Activity = {
  id: number
  title: string
  category: string
  date: string
  location: string
  description: string
  images: ActivityImage[]
}

export type ActivityInput = Omit<Activity, 'id' | 'images'>

type ApiActivityImage = {
  id: number
  image_url: string
  sort_order?: number
  position?: number
}

type ApiActivity = {
  id: number
  title: string
  category: string
  activity_date: string
  location: string
  description: string
  images?: ApiActivityImage[]
}

function fromApi(activity: ApiActivity): Activity {
  return {
    id: Number(activity.id),
    title: activity.title,
    category: activity.category,
    date: activity.activity_date || '',
    location: activity.location || '',
    description: activity.description,
    images: (activity.images ?? [])
      .map((image, index) => ({ id: Number(image.id), imageUrl: image.image_url, position: image.position ?? image.sort_order ?? index }))
      .filter(image => Boolean(image.imageUrl))
      .sort((left, right) => left.position - right.position)
  }
}

export async function getActivities(): Promise<Activity[]> {
  const result = await apiRequest<{ activities?: ApiActivity[] }>('/api/activities')
  return (result.activities ?? []).map(fromApi)
}

export async function getActivity(id: number): Promise<Activity> {
  const result = await apiRequest<{ activity?: ApiActivity }>('/api/activities/' + encodeURIComponent(String(id)))
  if (!result.activity) throw new Error('This activity could not be found.')
  return fromApi(result.activity)
}

function matchesInput(activity: Activity, input: ActivityInput) {
  return activity.title === input.title && activity.category === input.category && activity.date === input.date && activity.location === input.location && activity.description === input.description
}

export async function createActivity(input: ActivityInput, existingIds: number[]): Promise<{ activity: Activity; activities: Activity[] }> {
  await apiRequest<unknown>('/api/activities', {
    method: 'POST',
    body: JSON.stringify({
      title: input.title,
      category: input.category,
      activity_date: input.date,
      location: input.location,
      description: input.description
    })
  })
  const activities = await getActivities()
  const existing = new Set(existingIds)
  const created = activities.filter(activity => !existing.has(activity.id) && matchesInput(activity, input))
    .sort((left, right) => right.id - left.id)[0]
  const match = created ?? activities.filter(activity => matchesInput(activity, input)).sort((left, right) => right.id - left.id)[0]
  if (!match) throw new Error('The activity was created but could not be retrieved. Refresh the activity list and try uploading its images.')
  return { activity: match, activities }
}

export async function updateActivity(id: number, input: ActivityInput): Promise<Activity[]> {
  await apiRequest(`/api/activities/${encodeURIComponent(String(id))}`, {
    method: 'PATCH',
    body: JSON.stringify({
      title: input.title,
      category: input.category,
      activity_date: input.date,
      location: input.location,
      description: input.description
    })
  })
  return getActivities()
}

export async function deleteActivity(id: number): Promise<Activity[]> {
  await apiRequest(`/api/activities/${encodeURIComponent(String(id))}`, { method: 'DELETE' })
  return getActivities()
}

export async function uploadActivityImage(activityId: number, file: File) {
  const form = new FormData()
  form.append('file', file, file.name)
  await apiRequest<unknown>(`/api/activities/${encodeURIComponent(String(activityId))}/images`, { method: 'POST', body: form })
}

export async function updateActivityImagePosition(imageId: number, position: number) {
  if (![0, 1, 2].includes(position)) throw new Error('Image position must be 0, 1, or 2.')
  await apiRequest(`/api/activity-images/${encodeURIComponent(String(imageId))}`, {
    method: 'PATCH',
    body: JSON.stringify({ position })
  })
}

export async function deleteActivityImage(imageId: number) {
  await apiRequest(`/api/activity-images/${encodeURIComponent(String(imageId))}`, { method: 'DELETE' })
}
