import seedMembers from '../data/members.json'

export type Member = {
  id: string
  name: string
  email: string
  mobile: string
  age: number
  city: string
  photo: string
  status: 'Approved' | 'Pending Approval' | 'Rejected'
  publicDisplay: boolean
  joinedAt?: string
}
export type NewMember = Omit<Member, 'id' | 'status' | 'joinedAt'>

const STORAGE_KEY = 'anbinum-members-v1'
const initialMembers = seedMembers as Member[]

export function getMembers(): Member[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as Member[]
    return [...initialMembers, ...saved]
  } catch {
    return initialMembers
  }
}

export function exportMembers(): Member[] {
  const seedIds = new Set(initialMembers.map(member => member.id))
  return getMembers().filter(member => !seedIds.has(member.id))
}

export function importMembers(input: unknown): Member[] {
  if (!Array.isArray(input)) throw new Error('The JSON file must contain an array of applications.')
  const members = input as Member[]
  const valid = members.every(member => member && typeof member.id === 'string' && typeof member.name === 'string' && typeof member.email === 'string' && typeof member.mobile === 'string' && typeof member.city === 'string' && typeof member.photo === 'string' && typeof member.publicDisplay === 'boolean' && ['Approved', 'Pending Approval', 'Rejected'].includes(member.status))
  if (!valid) throw new Error('The JSON file has an invalid application record.')
  const seedIds = new Set(initialMembers.map(member => member.id))
  const imported = members.filter(member => !seedIds.has(member.id)).map(member => ({ ...member, photo: '' }))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(imported))
  return getMembers()
}

export function addMember(input: NewMember): Member {
  const member: Member = {
    ...input,
    id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    status: 'Pending Approval',
    publicDisplay: false,
    joinedAt: new Date().toISOString()
  }
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as Member[]
  // Profile photo previews are temporary; durable image storage belongs in a backend service.
  const durableMember = { ...member, photo: '' }
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...saved, durableMember]))
  return member
}

export function updateMember(id: string, changes: Partial<Member>): Member[] {
  const updated = getMembers().map(member => member.id === id ? { ...member, ...changes, id } : member)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.filter(member => !initialMembers.some(seed => seed.id === member.id)).map(member => ({ ...member, photo: '' }))))
  return updated
}

export function deleteMember(id: string): Member[] {
  const updated = getMembers().filter(member => member.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.filter(member => !initialMembers.some(seed => seed.id === member.id))))
  return updated
}

export function getApprovedMembers(): Member[] { return getMembers().filter(member => member.status === 'Approved' && member.publicDisplay) }
export function getMemberCount(): number { return getMembers().length }
