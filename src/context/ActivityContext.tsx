import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createActivity as createActivityRequest, deleteActivity as deleteActivityRequest, deleteActivityImage as deleteActivityImageRequest, getActivities, getActivity, updateActivity as updateActivityRequest, updateActivityImagePosition as updateImagePositionRequest, uploadActivityImage as uploadActivityImageRequest, type Activity, type ActivityInput } from '../services/activityService'

type ActivityContextValue = {
  activities: Activity[]
  ready: boolean
  error: string
  refreshActivities: () => Promise<void>
  getActivity: (id: number) => Promise<Activity>
  createActivity: (input: ActivityInput) => Promise<Activity>
  updateActivity: (id: number, input: ActivityInput) => Promise<void>
  deleteActivity: (id: number) => Promise<void>
  uploadImage: (activityId: number, file: File) => Promise<Activity[]>
  updateImagePosition: (imageId: number, position: number) => Promise<Activity[]>
  deleteImage: (imageId: number) => Promise<Activity[]>
}

const ActivityContext = createContext<ActivityContextValue | null>(null)

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [activities, setActivities] = useState<Activity[]>([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  const refreshActivities = async () => {
    setReady(false)
    setError('')
    try {
      setActivities(await getActivities())
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Unable to load activities.')
    } finally {
      setReady(true)
    }
  }

  useEffect(() => { void refreshActivities() }, [])

  const create = async (input: ActivityInput) => {
    const result = await createActivityRequest(input, activities.map(activity => activity.id))
    setActivities(result.activities)
    return result.activity
  }

  const update = async (id: number, input: ActivityInput) => setActivities(await updateActivityRequest(id, input))
  const remove = async (id: number) => setActivities(await deleteActivityRequest(id))

  const refreshAfterImageChange = async (action: () => Promise<void>): Promise<Activity[]> => {
    await action()
    try {
      const refreshed = await getActivities()
      setActivities(refreshed)
      setError('')
      return refreshed
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'The image changed, but activities could not be refreshed.')
      return activities
    }
  }

  const uploadImage = async (activityId: number, file: File) => refreshAfterImageChange(() => uploadActivityImageRequest(activityId, file))
  const updateImagePosition = async (imageId: number, position: number) => refreshAfterImageChange(() => updateImagePositionRequest(imageId, position))
  const deleteImage = async (imageId: number) => refreshAfterImageChange(() => deleteActivityImageRequest(imageId))

  return <ActivityContext.Provider value={{ activities, ready, error, refreshActivities, getActivity, createActivity: create, updateActivity: update, deleteActivity: remove, uploadImage, updateImagePosition, deleteImage }}>{children}</ActivityContext.Provider>
}

export function useActivities() {
  const value = useContext(ActivityContext)
  if (!value) throw new Error('useActivities must be used inside ActivityProvider')
  return value
}
