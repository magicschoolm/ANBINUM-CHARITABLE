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

const DATABASE_NAME = 'anbinum-volunteer-records'
const STORE_NAME = 'volunteers'
const FALLBACK_KEY = 'anbinum-volunteers-json-v1'
const LEGACY_KEY = 'anbinum-volunteers'

type LegacyVolunteer = Omit<Partial<Volunteer>, 'availability'> & {
  availability?: string | string[]
  name?: string
  interest?: string
  submittedAt?: string
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)

  return new Promise(resolve => {
    const request = indexedDB.open(DATABASE_NAME, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => resolve(null)
    request.onblocked = () => resolve(null)
  })
}

function readLocalRecords(key: string): Volunteer[] {
  try {
    const records: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(records) ? records as Volunteer[] : []
  } catch {
    return []
  }
}

function writeFallback(records: Volunteer[]) {
  localStorage.setItem(FALLBACK_KEY, JSON.stringify(records))
}

function legacyRecords(): Volunteer[] {
  return readLocalRecords(LEGACY_KEY).map((value, index) => {
    const legacy = value as LegacyVolunteer
    const availability = Array.isArray(legacy.availability)
      ? legacy.availability.filter((item): item is string => typeof item === 'string')
      : typeof legacy.availability === 'string' && legacy.availability.trim()
        ? [legacy.availability.trim()]
        : []
    const status: VolunteerStatus = legacy.status === 'Approved' || legacy.status === 'Rejected' ? legacy.status : 'Pending'
    return {
      id: legacy.id || `VOL-LEGACY-${index + 1}-${Date.parse(legacy.submittedAt || legacy.registeredAt || '') || 0}`,
      fullName: legacy.fullName || legacy.name || '',
      email: legacy.email || '',
      mobile: legacy.mobile || '',
      city: legacy.city || '',
      availability,
      preferredActivities: legacy.preferredActivities || legacy.interest || '',
      message: legacy.message || '',
      registeredAt: legacy.registeredAt || legacy.submittedAt || new Date().toISOString(),
      status
    }
  })
}

function sortNewestFirst(records: Volunteer[]) {
  return records.sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
}

function getAllFromDatabase(database: IDBDatabase): Promise<Volunteer[]> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const request = transaction.objectStore(STORE_NAME).getAll()
    request.onsuccess = () => resolve(request.result as Volunteer[])
    request.onerror = () => reject(request.error)
  })
}

function putManyInDatabase(database: IDBDatabase, records: Volunteer[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const store = transaction.objectStore(STORE_NAME)
    records.forEach(record => store.put(record))
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

async function persistOne(record: Volunteer, mode: 'add' | 'put') {
  const database = await openDatabase()
  if (!database) {
    const records = readLocalRecords(FALLBACK_KEY)
    if (mode === 'add' && records.some(item => item.id === record.id)) throw new Error('Volunteer ID already exists.')
    const next = mode === 'add'
      ? [...records, record]
      : records.map(item => item.id === record.id ? record : item)
    if (mode === 'put' && !records.some(item => item.id === record.id)) next.push(record)
    writeFallback(next)
    return
  }

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const request = transaction.objectStore(STORE_NAME)[mode](record)
    request.onerror = () => reject(request.error)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

export async function getVolunteers(): Promise<Volunteer[]> {
  const legacy = legacyRecords()
  const database = await openDatabase()

  if (database) {
    try {
      const stored = await getAllFromDatabase(database)
      const merged = new Map(stored.map(record => [record.id, record]))
      readLocalRecords(FALLBACK_KEY).forEach(record => { if (!merged.has(record.id)) merged.set(record.id, record) })
      legacy.forEach(record => { if (!merged.has(record.id)) merged.set(record.id, record) })
      const records = sortNewestFirst(Array.from(merged.values()))
      const missing = records.filter(record => !stored.some(item => item.id === record.id))
      if (missing.length) await putManyInDatabase(database, missing)
      if (legacy.length) {
        localStorage.removeItem(LEGACY_KEY)
      }
      if (readLocalRecords(FALLBACK_KEY).length) localStorage.removeItem(FALLBACK_KEY)
      return records
    } catch {
      // Fall back to the JSON copy when IndexedDB is unavailable or fails.
    }
  }

  const stored = readLocalRecords(FALLBACK_KEY)
  const merged = new Map(stored.map(record => [record.id, record]))
  legacy.forEach(record => { if (!merged.has(record.id)) merged.set(record.id, record) })
  const records = sortNewestFirst(Array.from(merged.values()))
  writeFallback(records)
  if (legacy.length) localStorage.removeItem(LEGACY_KEY)
  return records
}

function createId() {
  return `VOL-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`}`
}

export async function addVolunteer(input: NewVolunteer): Promise<Volunteer> {
  const volunteer: Volunteer = {
    ...input,
    id: createId(),
    registeredAt: new Date().toISOString(),
    status: 'Pending'
  }
  await persistOne(volunteer, 'add')
  return volunteer
}

export async function updateVolunteer(id: string, changes: Partial<Omit<Volunteer, 'id'>>): Promise<Volunteer[]> {
  const records = await getVolunteers()
  const current = records.find(record => record.id === id)
  if (!current) throw new Error('Volunteer record was not found.')
  await persistOne({ ...current, ...changes, id }, 'put')
  return getVolunteers()
}

export async function deleteVolunteer(id: string): Promise<Volunteer[]> {
  const database = await openDatabase()
  if (!database) {
    const records = readLocalRecords(FALLBACK_KEY).filter(record => record.id !== id)
    writeFallback(records)
    return records
  }

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const request = transaction.objectStore(STORE_NAME).delete(id)
    request.onerror = () => reject(request.error)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
  return getVolunteers()
}
