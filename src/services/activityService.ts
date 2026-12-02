import seedActivities from '../data/activities.json'

export type Activity = {
  id: number
  title: string
  category: string
  date: string
  location: string
  images: string[]
  description: string
}

const DB_NAME = 'anbinum-content'
const STORE_NAME = 'activities'
const LOCAL_KEY = 'anbinum-activities'
type SeedActivity = Omit<Activity, 'images'> & { image: string }
const getSeedActivities = (): Activity[] => (seedActivities as SeedActivity[]).map(({ image, ...activity }) => ({ ...activity, images: [image] }))

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise(resolve => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => resolve(null)
  })
}

export async function getActivities(): Promise<Activity[]> {
  const database = await openDatabase()
  if (database) return new Promise(resolve => {
    const request = database.transaction(STORE_NAME).objectStore(STORE_NAME).get('list')
    request.onsuccess = () => resolve(request.result || getSeedActivities())
    request.onerror = () => resolve(getSeedActivities())
  })
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null') || getSeedActivities() }
  catch { return getSeedActivities() }
}

export async function saveActivities(activities: Activity[]): Promise<void> {
  const database = await openDatabase()
  if (!database) { localStorage.setItem(LOCAL_KEY, JSON.stringify(activities)); return }
  await new Promise<void>((resolve, reject) => {
    const request = database.transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME).put(activities, 'list')
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}
