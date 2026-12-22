import { useEffect, useState } from 'react'
import { CreditCard, Clock3, Eye, Search } from 'lucide-react'
import { listIdCards, updateIdCardStatus, type IdCard, type PersonType } from '../../services/idCardService'
import { IdCardPanel } from './IdCardModal'
import { AdminTrusteeManagement } from '../pages/TrusteeManagement'

export function UnifiedIdCardsSection({ mode = 'cards' }: { mode?: 'cards' | 'trustees' }) {
  return mode === 'trustees' ? <AdminTrusteeManagement embedded/> : <IssuedIdCardsView/>
}

function IssuedIdCardsView() {

  const [cards, setCards] = useState<IdCard[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [typeFilter, setTypeFilter] = useState<PersonType | ''>('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'revoked'>('all')
  const [search, setSearch] = useState('')
  const [selectedCard, setSelectedCard] = useState<{ card: IdCard; isNew: boolean } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({})

  async function loadCards() {
    setLoading(true)
    setError('')
    try {
      setCards(await listIdCards({ personType: typeFilter, status: statusFilter, search }))
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Unable to load issued ID cards.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setSelectedCard(null)
    setFeedback('')
    void loadCards()
  }, [typeFilter, statusFilter, search])

  const handleToggleCardStatus = async (card: IdCard) => {
    if (busyId) return
    const nextIsRevoked = card.cardStatus.toLowerCase() === 'active'
    const actionWord = nextIsRevoked ? 'revoke' : 'reactivate'
    if (!window.confirm(`Are you sure you want to ${actionWord} ID card ${card.membershipNumber} for ${card.personName}?`)) return
    setBusyId(card.id)
    setError('')
    setFeedback('')
    try {
      const result = await updateIdCardStatus(card.id, {
        cardStatus: nextIsRevoked ? 'revoked' : 'active',
        membershipStatus: nextIsRevoked ? 'suspended' : 'active'
      })
      setSelectedCard({ card: result.card, isNew: false })
      setFeedback(result.message)
      await loadCards()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not update ID card status.')
    } finally {
      setBusyId(null)
    }
  }

  const getInitials = (name: string) => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || 'A'

  return <div className="admin-unified-cards">
    {feedback && <p className="admin-feedback" role="status">{feedback}</p>}
    {error && <p className="admin-error-banner" role="alert">{error}</p>}

    {selectedCard && (
      <IdCardPanel
        card={selectedCard.card}
        isNew={selectedCard.isNew}
        busy={busyId === selectedCard.card.id}
        onToggleStatus={handleToggleCardStatus}
        onClose={() => setSelectedCard(null)}
      />
    )}

    <div className="admin-idcard-filters">
      <div className="admin-tabs" role="tablist" aria-label="Filter ID cards by category">
        {([
          ['', 'All Categories'],
          ['TRUSTEE', 'Trustee'],
          ['MEMBER', 'Member'],
          ['VOLUNTEER', 'Volunteer']
        ] as const).map(([value, label]) => (
          <button
            type="button"
            key={value || 'all'}
            className={typeFilter === value ? 'selected' : ''}
            aria-selected={typeFilter === value}
            onClick={() => setTypeFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="admin-idcard-controls">
        <label className="admin-volunteer-search admin-idcard-search">
          <span className="sr-only">Search ID cards by name or ID number</span>
          <Search size={15}/>
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search by name or ID number (e.g. ACT-2612-M001)"
          />
        </label>
        <select
          aria-label="Filter by card status"
          className="admin-idcard-select"
          value={statusFilter}
          onChange={event => setStatusFilter(event.target.value as 'all' | 'active' | 'revoked')}
        >
          <option value="all">All Card Statuses</option>
          <option value="active">Active</option>
          <option value="revoked">Revoked / Inactive</option>
        </select>
      </div>
    </div>

    {loading ? (
      <div className="admin-empty"><Clock3 size={24}/><p>Loading issued ID cards…</p></div>
    ) : cards.length ? (
      <div className="application-list">
        {cards.map(card => {
          const isActive = card.cardStatus.toLowerCase() === 'active'
          return <article className="application-card" key={card.id}>
            <div className="application-person">
              {card.photoUrl && !brokenPhotos[card.id] ? (
                <img className="member-avatar" src={card.photoUrl} alt={`${card.personName} photo`} onError={() => setBrokenPhotos(c => ({ ...c, [card.id]: true }))}/>
              ) : (
                <div className="member-avatar">{getInitials(card.personName)}</div>
              )}
              <div>
                <h2>{card.personName}</h2>
                <p><strong>{card.membershipNumber}</strong> · {card.membershipCategory}{card.designation ? ` · ${card.designation}` : ''}</p>
              </div>
              <span className={`status-pill ${isActive ? 'status-approved' : 'status-rejected'}`}>
                {isActive ? 'Active' : card.cardStatus.toUpperCase()}
              </span>
            </div>
            <dl className="application-details">
              <div><dt>ID Number</dt><dd><strong>{card.membershipNumber}</strong></dd></div>
              <div><dt>Category</dt><dd>{card.membershipCategory}{card.designation ? ` (${card.designation})` : ''}</dd></div>
              <div><dt>Issued Date</dt><dd>{card.cardIssueDate}</dd></div>
              <div><dt>Valid Until</dt><dd>{card.validUntil || 'Permanent / Active'}</dd></div>
              <div><dt>Membership Status</dt><dd>{card.membershipStatus.toUpperCase()}</dd></div>
              <div><dt>Card Status</dt><dd>{card.cardStatus.toUpperCase()}</dd></div>
              <div><dt>Member Since</dt><dd>{card.memberSince}</dd></div>
              <div><dt>Verification URL</dt><dd>{card.verificationUrl}</dd></div>
            </dl>
            <div className="application-controls">
              <div className="application-buttons">
                <button
                  type="button"
                  className="button button-dark"
                  onClick={() => setSelectedCard({ card, isNew: false })}
                >
                  <Eye size={15}/>View ID Card
                </button>
                <button
                  type="button"
                  className="button button-outline reject-button"
                  disabled={busyId === card.id}
                  onClick={() => void handleToggleCardStatus(card)}
                >
                  {isActive ? 'Revoke Card' : 'Reactivate Card'}
                </button>
              </div>
            </div>
          </article>
        })}
      </div>
    ) : (
      <div className="admin-empty">
        <CreditCard size={28}/>
        <h2>No issued ID cards found</h2>
        <p>Issue ID cards for approved members, volunteers, or trustees to manage them here.</p>
      </div>
    )}
  </div>
}
