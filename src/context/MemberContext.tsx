import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { addMember as submitMember, approveMember as approveMemberApplication, deleteMember as removeMember, getApprovedMembers, getMembers, updateMember as saveMemberChanges, uploadMemberPhoto as uploadPhoto, type CreatedMember, type Member, type MemberChanges, type NewMember } from '../services/memberService'
import { issueIdCard, type IdCard } from '../services/idCardService'

type MemberContextValue = {
  members: Member[]
  approvedMembers: Member[]
  applicationsReady: boolean
  applicationsError: string
  publicMembersReady: boolean
  publicMembersError: string
  refreshApplications: () => Promise<void>
  refreshPublicMembers: () => Promise<void>
  addMember: (member: NewMember) => Promise<CreatedMember>
  uploadMemberPhoto: (applicationId: string, file: File, uploadToken?: string, onProgress?: (percent: number) => void) => Promise<{ key: string; photoUrl: string }>
  approveMember: (id: string) => Promise<{ message: string }>
  issueMemberCard: (id: string) => Promise<{ card: IdCard; message: string }>
  updateMember: (id: string, changes: MemberChanges) => Promise<void>
  deleteMember: (id: string) => Promise<void>
}

const MemberContext = createContext<MemberContextValue | null>(null)

export function MemberProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<Member[]>([])
  const [approvedMembers, setApprovedMembers] = useState<Member[]>([])
  const [applicationsReady, setApplicationsReady] = useState(false)
  const [applicationsError, setApplicationsError] = useState('')
  const [publicMembersReady, setPublicMembersReady] = useState(false)
  const [publicMembersError, setPublicMembersError] = useState('')

  const refreshApplications = async () => {
    setApplicationsReady(false)
    setApplicationsError('')
    try {
      setMembers(await getMembers())
    } catch (issue) {
      setApplicationsError(issue instanceof Error ? issue.message : 'Unable to load membership applications.')
    } finally {
      setApplicationsReady(true)
    }
  }

  const refreshPublicMembers = async () => {
    setPublicMembersReady(false)
    setPublicMembersError('')
    try {
      setApprovedMembers(await getApprovedMembers())
    } catch (issue) {
      setPublicMembersError(issue instanceof Error ? issue.message : 'Unable to load public member profiles.')
    } finally {
      setPublicMembersReady(true)
    }
  }

  useEffect(() => { void refreshPublicMembers() }, [])

  const addMember = async (input: NewMember) => submitMember(input)

  const uploadMemberPhoto = async (applicationId: string, file: File, uploadToken?: string, onProgress?: (percent: number) => void) => uploadPhoto(applicationId, file, uploadToken, onProgress)

  const approveMember = async (id: string) => {
    const result = await approveMemberApplication(id)
    setMembers(result.members)
    await refreshPublicMembers()
    return { message: result.message }
  }

  const issueMemberCard = async (id: string) => {
    const result = await issueIdCard('MEMBER', id)
    setMembers(await getMembers())
    return result
  }

  const updateMember = async (id: string, changes: MemberChanges) => {
    setMembers(await saveMemberChanges(id, changes))
    if (changes.status !== undefined || changes.publicDisplay !== undefined) await refreshPublicMembers()
  }

  const deleteMember = async (id: string) => {
    setMembers(await removeMember(id))
    await refreshPublicMembers()
  }

  return <MemberContext.Provider value={{ members, approvedMembers, applicationsReady, applicationsError, publicMembersReady, publicMembersError, refreshApplications, refreshPublicMembers, addMember, uploadMemberPhoto, approveMember, issueMemberCard, updateMember, deleteMember }}>{children}</MemberContext.Provider>
}

export function useMembers() {
  const value = useContext(MemberContext)
  if (!value) throw new Error('useMembers must be used inside MemberProvider')
  return value
}
