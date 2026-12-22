import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, CheckCircle2, Copy, Download, ExternalLink, X } from 'lucide-react'
import { downloadDataUrl, generateQrPng, type IdCard } from '../../services/idCardService'

const trustLogo = '/anbinum-logo.webp'

type IdCardPanelProps = {
  card: IdCard
  isNew?: boolean
  onClose: () => void
  onToggleStatus?: (card: IdCard) => Promise<void>
  busy?: boolean
}

export function IdCardPanel({ card, isNew = false, onClose, onToggleStatus, busy = false }: IdCardPanelProps) {
  const [pngUrl, setPngUrl] = useState('')
  const [qrError, setQrError] = useState('')
  const [copiedUrl, setCopiedUrl] = useState(false)
  const [photoFailed, setPhotoFailed] = useState(false)

  useEffect(() => {
    let active = true
    setQrError('')
    setPngUrl('')
    setPhotoFailed(false)
    void generateQrPng(card.verificationUrl)
      .then(url => { if (active) setPngUrl(url) })
      .catch(() => { if (active) setQrError('Could not generate QR code for this verification URL.') })
    return () => { active = false }
  }, [card.verificationUrl])

  const copyVerificationUrl = async () => {
    try {
      await navigator.clipboard.writeText(card.verificationUrl)
      setCopiedUrl(true)
      setTimeout(() => setCopiedUrl(false), 2000)
    } catch {
      setQrError('Could not copy verification URL automatically. Please copy it from the box.')
    }
  }

  const isActive = card.cardStatus.toLowerCase() === 'active'
  const initials = card.personName.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || 'A'

  return <section className="admin-credential-panel" aria-labelledby="issued-credential-title">
    <div className="admin-credential-main">
      <div className="admin-credential-brand">
        <img src={trustLogo} alt="Anbinum Charitable Trust"/>
        <span>ANBINUM CHARITABLE TRUST · {isActive ? 'VERIFIED ACTIVE' : card.cardStatus.toUpperCase()}</span>
      </div>
      <div className="admin-credential-header">
        {card.photoUrl && !photoFailed ? (
          <img className="admin-credential-avatar" src={card.photoUrl} alt={`${card.personName} photo`} onError={() => setPhotoFailed(true)}/>
        ) : (
          <div className="admin-credential-avatar admin-credential-initials">{initials}</div>
        )}
        <div>
          <div className="eyebrow"><span/> {isNew ? 'NEW ID CARD ISSUED' : `${card.personType} ID CARD`} · {isActive ? 'ACTIVE' : card.cardStatus.toUpperCase()}</div>
          <h2 id="issued-credential-title">{card.personName} · {card.membershipNumber}</h2>
          {card.designation && <p className="admin-credential-designation">{card.designation}</p>}
        </div>
      </div>
      <p>Category: <strong>{card.membershipCategory}</strong>{card.designation ? ` · Designation: ${card.designation}` : ''} · Issued: {card.cardIssueDate}{card.validUntil ? ` · Valid until: ${card.validUntil}` : ' · Permanent / Active'}. Public verification encodes only credential status.</p>
      <div className="admin-credential-url-row">
        <input type="text" readOnly value={card.verificationUrl} aria-label="Verification URL"/>
        <button type="button" className="button button-gold" onClick={() => void copyVerificationUrl()}><Copy size={14}/>{copiedUrl ? 'Copied' : 'Copy URL'}</button>
      </div>
      {qrError && <p className="admin-error-banner" role="alert">{qrError}</p>}
      <div className="admin-credential-actions">
        <Link className="button button-outline" to={`/m/${encodeURIComponent(card.memberSlug)}`} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/>Open Verification Page</Link>
        <button type="button" className="button button-outline" disabled={!pngUrl} onClick={() => pngUrl && downloadDataUrl(pngUrl, `${card.membershipNumber}-qr.png`)}><Download size={14}/>Download QR PNG</button>
        {onToggleStatus && (
          <button type="button" className="button button-outline" disabled={busy} onClick={() => void onToggleStatus(card)}>
            {isActive ? <Ban size={14}/> : <CheckCircle2 size={14}/>}
            {isActive ? 'Revoke Card' : 'Reactivate Card'}
          </button>
        )}
        <button type="button" className="button button-outline" onClick={onClose} aria-label="Close ID card panel"><X size={14}/>Close</button>
      </div>
    </div>
    <div className="admin-credential-qr">
      {pngUrl ? <img src={pngUrl} alt={`QR code for ${card.membershipNumber}`}/> : <div className="admin-qr-loading">Generating QR…</div>}
      <small>Scan to verify `/m/{card.memberSlug}`</small>
    </div>
  </section>
}
