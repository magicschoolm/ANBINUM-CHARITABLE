import { createContext, useContext, useState, type ReactNode } from 'react'
import { addMember as saveMember, getMembers, importMembers as loadMembers, updateMember as saveMemberChanges, type Member, type NewMember } from '../services/memberService'

type MemberContextValue = { members: Member[]; approvedMembers: Member[]; addMember: (member: NewMember) => Member; updateMember: (id: string, changes: Partial<Member>) => void; importMembers: (members: unknown) => void; isDuplicate: (email: string, mobile: string) => boolean }
const MemberContext = createContext<MemberContextValue | null>(null)
export function MemberProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<Member[]>(getMembers)
  const isDuplicate = (email: string, mobile: string) => members.some(m => (m.email && m.email.toLowerCase() === email.toLowerCase()) || (m.mobile && m.mobile.replace(/\D/g, '') === mobile.replace(/\D/g, '')))
  const addMember = (input: NewMember) => {
    const member = saveMember(input)
    setMembers(current => [...current, member])
    return member
  }
  const updateMember = (id: string, changes: Partial<Member>) => setMembers(saveMemberChanges(id, changes))
  const importMembers = (input: unknown) => setMembers(loadMembers(input))
  return <MemberContext.Provider value={{ members, approvedMembers: members.filter(m => m.status === 'Approved' && m.publicDisplay), addMember, updateMember, importMembers, isDuplicate }}>{children}</MemberContext.Provider>
}
export function useMembers() { const value = useContext(MemberContext); if (!value) throw new Error('useMembers must be used inside MemberProvider'); return value }
