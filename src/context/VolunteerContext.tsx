import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { addVolunteer as saveVolunteer, deleteVolunteer as removeVolunteer, getVolunteers, updateVolunteer as saveVolunteerChanges, type NewVolunteer, type Volunteer } from '../services/volunteerService'

type VolunteerContextValue = {
  volunteers: Volunteer[]
  ready: boolean
  addVolunteer: (volunteer: NewVolunteer) => Promise<Volunteer>
  updateVolunteer: (id: string, changes: Partial<Omit<Volunteer, 'id'>>) => Promise<void>
  deleteVolunteer: (id: string) => Promise<void>
  isDuplicate: (email: string, mobile: string) => boolean
}

const VolunteerContext = createContext<VolunteerContextValue | null>(null)

export function VolunteerProvider({ children }: { children: ReactNode }) {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    getVolunteers().then(records => {
      if (active) setVolunteers(records)
    }).catch(() => {
      if (active) setVolunteers([])
    }).finally(() => {
      if (active) setReady(true)
    })
    return () => { active = false }
  }, [])

  const isDuplicate = (email: string, mobile: string) => volunteers.some(volunteer =>
    volunteer.email.toLowerCase() === email.trim().toLowerCase() ||
    volunteer.mobile.replace(/\D/g, '') === mobile.replace(/\D/g, '')
  )

  const addVolunteer = async (input: NewVolunteer) => {
    const volunteer = await saveVolunteer(input)
    setVolunteers(current => [volunteer, ...current])
    return volunteer
  }

  const updateRecord = async (id: string, changes: Partial<Omit<Volunteer, 'id'>>) => {
    setVolunteers(await saveVolunteerChanges(id, changes))
  }

  const deleteRecord = async (id: string) => {
    setVolunteers(await removeVolunteer(id))
  }

  return <VolunteerContext.Provider value={{ volunteers, ready, addVolunteer, updateVolunteer: updateRecord, deleteVolunteer: deleteRecord, isDuplicate }}>{children}</VolunteerContext.Provider>
}

export function useVolunteers() {
  const value = useContext(VolunteerContext)
  if (!value) throw new Error('useVolunteers must be used inside VolunteerProvider')
  return value
}
