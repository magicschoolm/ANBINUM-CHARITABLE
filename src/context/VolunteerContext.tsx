import { createContext, useContext, useState, type ReactNode } from 'react'
import { addVolunteer as saveVolunteer, deleteVolunteer as removeVolunteer, getVolunteers, updateVolunteer as saveVolunteerChanges, type NewVolunteer, type Volunteer } from '../services/volunteerService'
import { issueIdCard, type IdCard } from '../services/idCardService'

type VolunteerContextValue = {
  volunteers: Volunteer[]
  ready: boolean
  error: string
  refreshVolunteers: () => Promise<void>
  addVolunteer: (volunteer: NewVolunteer) => Promise<Volunteer>
  updateVolunteer: (id: string, changes: Partial<Omit<Volunteer, 'id'>>) => Promise<void>
  issueVolunteerCard: (id: string) => Promise<{ card: IdCard; message: string }>
  deleteVolunteer: (id: string) => Promise<void>
}

const VolunteerContext = createContext<VolunteerContextValue | null>(null)

export function VolunteerProvider({ children }: { children: ReactNode }) {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  const refreshVolunteers = async () => {
    setReady(false)
    setError('')
    try {
      setVolunteers(await getVolunteers())
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Unable to load volunteer applications.')
    } finally {
      setReady(true)
    }
  }

  const addVolunteer = async (input: NewVolunteer) => {
    const volunteer = await saveVolunteer(input)
    setVolunteers(current => [volunteer, ...current])
    return volunteer
  }

  const updateRecord = async (id: string, changes: Partial<Omit<Volunteer, 'id'>>) => {
    setVolunteers(await saveVolunteerChanges(id, changes))
  }

  const issueVolunteerCard = async (id: string) => {
    const result = await issueIdCard('VOLUNTEER', id)
    setVolunteers(await getVolunteers())
    return result
  }

  const deleteRecord = async (id: string) => {
    setVolunteers(await removeVolunteer(id))
  }

  return <VolunteerContext.Provider value={{ volunteers, ready, error, refreshVolunteers, addVolunteer, updateVolunteer: updateRecord, issueVolunteerCard, deleteVolunteer: deleteRecord }}>{children}</VolunteerContext.Provider>
}

export function useVolunteers() {
  const value = useContext(VolunteerContext)
  if (!value) throw new Error('useVolunteers must be used inside VolunteerProvider')
  return value
}
