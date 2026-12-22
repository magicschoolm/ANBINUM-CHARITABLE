import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertCircle, Calendar, CheckCircle2, Clock3, CreditCard, ShieldAlert, ShieldCheck } from 'lucide-react'
import { generateQrPng, verifyIdCard, type VerifiedIdCard } from './services/idCardService'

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
  const [credential, setCredential] = useState<VerifiedIdCard | null>(null)
  const [qrUrl, setQrUrl] = useState('')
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

    void verifyIdCard(slug.trim())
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

  useEffect(() => {
    let active = true
    const targetUrl = credential?.member?.verificationUrl || (typeof window !== 'undefined' ? window.location.href : '')
    if (!credential?.member || !targetUrl) {
      setQrUrl('')
      return
    }
    void generateQrPng(targetUrl)
      .then(url => { if (active) setQrUrl(url) })
      .catch(() => { if (active) setQrUrl('') })
    return () => { active = false }
  }, [credential])

  const member = credential?.member
  const isVerifiedActive = Boolean(credential?.valid)
  const isExpired = member?.membershipStatus === 'expired'
  const isRevoked = member?.cardStatus === 'revoked'
  const roleLabel = member?.personType === 'TRUSTEE' ? 'Trustee' : member?.personType === 'VOLUNTEER' ? 'Volunteer' : 'Member'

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
              <strong>{isVerifiedActive ? `Active ${roleLabel}` : isRevoked ? 'Card Revoked' : isExpired ? 'Membership Expired' : 'Credential Inactive'}</strong>
              <span>
                {isVerifiedActive
                  ? `Verified official ${roleLabel.toLowerCase()} of Anbinum Charitable Trust in good standing.`
                  : isRevoked
                    ? 'This ID card has been revoked and is no longer active for verification.'
                    : 'This credential is not currently active.'}
              </span>
            </div>
          </div>

          <div className="verify-member-hero">
            <div className="verify-member-primary">
              <div className="verify-avatar">
                {member.photoUrl && !photoFailed ? (
                  <img src={member.photoUrl} alt={`${member.fullName} profile photo`} onError={() => setPhotoFailed(true)}/>
                ) : (
                  <span>{getInitials(member.fullName)}</span>
                )}
              </div>
              <div className="verify-member-identity">
                <span className="verify-category-pill">
                  {member.membershipCategory.toUpperCase()}
                  {member.designation ? ` · ${member.designation.toUpperCase()}` : ''}
                </span>
                <h2>{member.fullName}</h2>
                {member.designation && <p className="verify-member-designation">{member.designation}</p>}
                <p className="verify-member-number"><CreditCard size={14}/>{member.personType === 'TRUSTEE' ? 'Trustee ID' : 'Membership No'}: <strong>{member.membershipNumber}</strong></p>
              </div>
            </div>
            {qrUrl && (
              <div className="verify-qr-box" aria-label={`QR verification code for ${member.membershipNumber}`}>
                <img src={qrUrl} alt={`QR code for ${member.membershipNumber}`}/>
                <span>Scan to verify</span>
              </div>
            )}
          </div>

          <dl className="verify-details-grid">
            <div>
              <dt>CREDENTIAL CATEGORY</dt>
              <dd>{member.membershipCategory}</dd>
            </div>
            {member.designation && (
              <div>
                <dt>DESIGNATION</dt>
                <dd>{member.designation}</dd>
              </div>
            )}
            <div>
              <dt>{member.personType === 'TRUSTEE' ? 'TRUSTEE SINCE' : member.personType === 'VOLUNTEER' ? 'VOLUNTEER SINCE' : 'MEMBER SINCE'}</dt>
              <dd className="verify-date-value"><Calendar size={13}/>{formatDisplayDate(member.memberSince)}</dd>
            </div>
            <div>
              <dt>CARD VALIDITY</dt>
              <dd>{member.validUntil ? `Valid until ${formatDisplayDate(member.validUntil)}` : 'Permanent / Active'}</dd>
            </div>
            <div>
              <dt>VERIFICATION STATUS</dt>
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
