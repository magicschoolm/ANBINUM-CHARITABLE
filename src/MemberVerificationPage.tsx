import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertCircle, Calendar, CheckCircle2, Clock3, CreditCard, ShieldAlert, ShieldCheck } from 'lucide-react'
import { verifyMembershipCard, type VerifiedMembershipCard } from './services/memberService'

const trustLogo = '/anbinum-logo.webp'

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'A'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function formatDisplayDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? new Date(`${dateStr}T00:00:00Z`) : new Date(dateStr)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

function formatVerifiedTimestamp(iso: string): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return iso
  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  })
}

export function MemberVerificationPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [credential, setCredential] = useState<VerifiedMembershipCard | null>(null)
  const [photoFailed, setPhotoFailed] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setCredential(null)
    setPhotoFailed(false)

    if (!slug.trim()) {
      setError('No membership identifier was provided.')
      setLoading(false)
      return
    }

    void verifyMembershipCard(slug.trim())
      .then(result => {
        if (!active) return
        setCredential(result)
      })
      .catch(issue => {
        if (!active) return
        setError(issue instanceof Error ? issue.message : 'Unable to verify membership credential.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [slug])

  const member = credential?.member
  const isVerifiedActive = Boolean(credential?.valid)
  const isExpired = member?.membershipStatus === 'expired'
  const isRevoked = member?.cardStatus === 'revoked'

  return <section className="verify-page" aria-labelledby="verify-heading">
    <div className="verify-page-shell">
      <header className="verify-page-heading">
        <div className="eyebrow"><span/>OFFICIAL DIGITAL VERIFICATION</div>
        <h1 id="verify-heading">Membership Card Verification</h1>
        <p>Live credential status issued by Anbinum Charitable Trust · Reg. No. 223/2026</p>
      </header>

      {loading ? (
        <div className="verify-card verify-state-card" role="status">
          <Clock3 size={28}/>
          <h2>Verifying membership credential…</h2>
          <p>Checking live status from Anbinum Charitable Trust records.</p>
        </div>
      ) : error || !member ? (
        <div className="verify-card" role="alert">
          <div className="verify-card-header">
            <div className="verify-brand">
              <span className="verify-brand-logo"><img src={trustLogo} alt="Anbinum Charitable Trust logo"/></span>
              <div>
                <strong>ANBINUM CHARITABLE TRUST</strong>
                <span>Tamil Nadu Registered Trust · 223/2026</span>
              </div>
            </div>
            <span className="verify-header-badge verify-badge-invalid"><AlertCircle size={13}/>NOT VERIFIED</span>
          </div>
          <div className="verify-status-banner is-invalid">
            <ShieldAlert size={19}/>
            <div>
              <strong>Membership Credential Not Found</strong>
              <span>{error || 'This verification link is invalid, inactive, or has been revoked.'}</span>
            </div>
          </div>
          <div className="verify-empty-body">
            <p>If you believe this is an error, please contact Anbinum Charitable Trust directly.</p>
            <Link className="button button-outline" to="/">Return to Home</Link>
          </div>
          <footer className="verify-card-footer">
            <ShieldCheck size={14}/>
            <span>Public verification displays credential status only. Personal contact details remain private.</span>
          </footer>
        </div>
      ) : (
        <article className="verify-card" aria-label={`Membership card for ${member.fullName}`}>
          <div className="verify-card-header">
            <div className="verify-brand">
              <span className="verify-brand-logo"><img src={trustLogo} alt="Anbinum Charitable Trust logo"/></span>
              <div>
                <strong>ANBINUM CHARITABLE TRUST</strong>
                <span>Tamil Nadu Registered Trust · 223/2026</span>
              </div>
            </div>
            <span className={`verify-header-badge ${isVerifiedActive ? 'is-active' : 'is-inactive'}`}>
              {isVerifiedActive ? <CheckCircle2 size={13}/> : <AlertCircle size={13}/>}
              {isVerifiedActive ? 'VERIFIED ACTIVE' : isRevoked ? 'CARD REVOKED' : isExpired ? 'EXPIRED' : 'INACTIVE'}
            </span>
          </div>

          <div className={`verify-status-banner ${isVerifiedActive ? 'is-active' : 'is-invalid'}`}>
            {isVerifiedActive ? <CheckCircle2 size={19}/> : <ShieldAlert size={19}/>}
            <div>
              <strong>{isVerifiedActive ? 'Active Member' : isRevoked ? 'Card Revoked' : isExpired ? 'Membership Expired' : 'Membership Inactive'}</strong>
              <span>
                {isVerifiedActive
                  ? 'Verified official member of Anbinum Charitable Trust in good standing.'
                  : isRevoked
                    ? 'This membership card is no longer active for verification.'
                    : 'This membership credential is not currently active.'}
              </span>
            </div>
          </div>

          <div className="verify-member-hero">
            <div className="verify-avatar">
              {member.photoUrl && !photoFailed ? (
                <img src={member.photoUrl} alt={`${member.fullName} profile photo`} onError={() => setPhotoFailed(true)}/>
              ) : (
                <span>{getInitials(member.fullName)}</span>
              )}
            </div>
            <div className="verify-member-identity">
              <span className="verify-category-pill">{member.membershipCategory.toUpperCase()}</span>
              <h2>{member.fullName}</h2>
              <p className="verify-member-number"><CreditCard size={14}/>Membership No: <strong>{member.membershipNumber}</strong></p>
            </div>
          </div>

          <dl className="verify-details-grid">
            <div>
              <dt>MEMBERSHIP CATEGORY</dt>
              <dd>{member.membershipCategory}</dd>
            </div>
            <div>
              <dt>MEMBER SINCE</dt>
              <dd className="verify-date-value"><Calendar size={13}/>{formatDisplayDate(member.memberSince)}</dd>
            </div>
            <div>
              <dt>MEMBERSHIP VALIDITY</dt>
              <dd>{member.validUntil ? `Valid until ${formatDisplayDate(member.validUntil)}` : 'Active'}</dd>
            </div>
            <div>
              <dt>MEMBERSHIP STATUS</dt>
              <dd>
                <span className={`verify-status-pill ${member.membershipStatus === 'active' ? 'is-active' : 'is-inactive'}`}>
                  {member.membershipStatus.toUpperCase()}
                </span>
              </dd>
            </div>
            <div>
              <dt>PHYSICAL CARD STATUS</dt>
              <dd>
                <span className={`verify-status-pill ${member.cardStatus === 'active' ? 'is-active' : 'is-inactive'}`}>
                  {member.cardStatus.toUpperCase()}
                </span>
              </dd>
            </div>
            <div>
              <dt>VERIFIED TIMESTAMP</dt>
              <dd>{formatVerifiedTimestamp(credential.verifiedAt)}</dd>
            </div>
          </dl>

          <footer className="verify-card-footer">
            <ShieldCheck size={14}/>
            <span>Public verification displays credential status only. Personal contact details remain private.</span>
          </footer>
        </article>
      )}
    </div>
  </section>
}
