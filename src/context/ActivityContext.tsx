import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { getActivities, saveActivities, type Activity } from '../services/activityService'

type ActivityContextValue = { activities: Activity[]; saveActivity: (activity: Activity) => Promise<void>; deleteActivity: (id: number) => Promise<void> }
const ActivityContext = createContext<ActivityContextValue | null>(null)

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [activities, setActivities] = useState<Activity[]>([])
  const [ready, setReady] = useState(false)
  useEffect(() => { getActivities().then(items => { setActivities(items); setReady(true) }) }, [])
  const persist = async (items: Activity[]) => { setActivities(items); await saveActivities(items) }
  const saveActivity = async (activity: Activity) => {
    const items = activities.some(item => item.id === activity.id) ? activities.map(item => item.id === activity.id ? activity : item) : [activity, ...activities]
    await persist(items)
  }
  const deleteActivity = async (id: number) => persist(activities.filter(item => item.id !== id))
  return <ActivityContext.Provider value={{ activities: ready ? activities : [], saveActivity, deleteActivity }}>{children}</ActivityContext.Provider>
}

export function useActivities() {
  const value = useContext(ActivityContext)
  if (!value) throw new Error('useActivities must be used inside ActivityProvider')
  return value
}
