import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X, ArrowUpRight, CheckCircle2, Phone, Mail, Camera, RefreshCw, Trash2 } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { useMembers } from '../context/MemberContext'
import type { CreatedMember } from '../services/memberService'
const trustLogo = '/anbinum-logo.webp'
const allowedPhotoTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const allowedPhotoExtensions = /\.(jpe?g|png|webp)$/i
const maxPhotoSize = 5 * 1024 * 1024
const formatFileSize = (bytes: number) => bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

const navItems = [{ path: '/', labelIndex: 0 }, { path: '/blood-connect', labelIndex: 8 }, { path: '/mission', labelIndex: 2 }, { path: '/activities', labelIndex: 3 }, { path: '/gallery', labelIndex: 4 }, { path: '/volunteer', labelIndex: 6 }, { path: '/about', labelIndex: 1 }, { path: '/contact', labelIndex: 7 }]
export function Brand({ light = false }: { light?: boolean }) { return <Link to="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="Anbinum Charitable Trust home"><img className="brand-logo" src={trustLogo} alt="Anbinum Charitable Trust logo"/></Link> }
export function Navbar({ onJoin }: { onJoin: () => void }) {
  const { language, setLanguage, t } = useLanguage()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => { const handler = () => setScrolled(window.scrollY > 32); window.addEventListener('scroll', handler); return () => window.removeEventListener('scroll', handler) }, [])
  useEffect(() => setOpen(false), [location.pathname])
  return <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${language === 'ta' ? 'is-tamil' : ''}`}><div className="nav-shell"><Brand /><nav className="desktop-nav" aria-label="Main navigation">{navItems.map(({ path, labelIndex }) => <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>{labelIndex === 8 ? (language === 'ta' ? 'இரத்த உதவி' : 'Blood Support') : t.nav[labelIndex]}</NavLink>)}</nav><div className="nav-actions"><button className="language-toggle" onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')} aria-label="Switch language">{language === 'en' ? 'தமிழ்' : 'EN'}</button><button className="button button-dark nav-join" onClick={onJoin}>{t.join}<ArrowUpRight size={15}/></button><button className="icon-button mobile-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close navigation' : 'Open navigation'}>{open ? <X/> : <Menu/>}</button></div></div><AnimatePresence>{open && <motion.nav className="mobile-nav" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} aria-label="Mobile navigation">{navItems.map(({ path, labelIndex }) => <NavLink key={path} to={path} end={path === '/'}>{labelIndex === 8 ? (language === 'ta' ? 'இரத்த உதவி' : 'Blood Support') : t.nav[labelIndex]}<ArrowUpRight size={15}/></NavLink>)}<button className="button button-dark" onClick={onJoin}>{t.join}</button></motion.nav>}</AnimatePresence></header>
}
export function Footer({ onJoin }: { onJoin: () => void }) {
  const { t, language } = useLanguage()
  return <footer className="site-footer"><div className="footer-top"><div className="footer-brand-block"><Brand light/><p>{t.footer}.<br/>{t.intro}</p></div><div><h4>Explore</h4><div className="footer-links"><Link to="/about">{t.nav[1]}</Link><Link to="/mission">{t.nav[2]}</Link><Link to="/activities">{t.nav[3]}</Link><Link to="/gallery">{t.nav[4]}</Link></div></div><div><h4>Get involved</h4><div className="footer-links"><Link to="/blood-connect">{language === 'ta' ? 'இரத்த உதவி' : 'Blood Support'}</Link><Link to="/volunteer">{t.nav[6]}</Link><button type="button" className="border-0 bg-transparent p-0 text-left text-[10px] font-normal leading-normal text-[#b6c0ca] hover:text-[#eddbb2]" onClick={onJoin}>Become a Member</button><Link to="/contact">{t.nav[7]}</Link></div></div><div className="footer-join"><div className="eyebrow">REGISTRATION</div><h4>Tamil Nadu · 223/2026</h4><button className="button button-gold" onClick={onJoin}>{t.join}<ArrowUpRight size={15}/></button><div className="footer-social-icons" aria-label="Social media"><a href="https://whatsapp.com/channel/0029VbEdzXxHFxOvKxbjmJ2w" target="_blank" rel="noopener noreferrer" aria-label="Anbinum WhatsApp channel" title="WhatsApp channel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.3 11.7a8.3 8.3 0 0 1-12.2 7.3L4 20l1.1-4a8.3 8.3 0 1 1 15.2-4.3Z"/><path d="M8.1 7.4c-.2.5-.4 1-.4 1.6 0 2.8 3.6 6.4 6.4 6.4.6 0 1.1-.2 1.6-.4l-1.9-1.9-1.3.7c-1.5-.7-2.5-1.7-3.2-3.2l.7-1.3-1.9-1.9Z"/></svg></a><a href="https://www.instagram.com/anbinum/" target="_blank" rel="noopener noreferrer" aria-label="Anbinum on Instagram" title="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5"/><circle cx="12" cy="12" r="4"/><circle className="footer-instagram-dot" cx="17.8" cy="6.4" r=".9"/></svg></a><a href="tel:+916380691783" aria-label="Call Anbinum Trust at +91 63806 91783" title="Call +91 63806 91783"><Phone size={25} aria-hidden="true"/></a><a href="mailto:anbinum.charity@gmail.com" aria-label="Email Anbinum Trust at anbinum.charity@gmail.com" title="Email anbinum.charity@gmail.com"><Mail size={24} aria-hidden="true"/></a></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Anbinum Charitable Trust</span><Link to="/privacy">Privacy policy</Link><span>{t.registered}</span></div></footer>
}

type MemberModalProps = { open: boolean; onClose: () => void }
export function MemberModal({ open, onClose }: MemberModalProps) {
  const { language, t } = useLanguage(); const { addMember, uploadMemberPhoto } = useMembers()
  const [error, setError] = useState(''); const [photoError, setPhotoError] = useState(''); const [success, setSuccess] = useState(false); const [loading, setLoading] = useState(false)
  const [photoFile, setPhotoFile] = useState<File | null>(null); const [photoPreview, setPhotoPreview] = useState('')
  const [uploadStage, setUploadStage] = useState<'idle' | 'submitting' | 'uploading'>('idle'); const [uploadProgress, setUploadProgress] = useState(0)
  const [pendingApplication, setPendingApplication] = useState<(CreatedMember & { email: string }) | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const clearPhoto = () => {
    setPhotoPreview(current => { if (current) URL.revokeObjectURL(current); return '' })
    setPhotoFile(null)
    setPhotoError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  useEffect(() => {
    if (!open) {
      setError(''); setSuccess(false); setUploadStage('idle'); setUploadProgress(0); setPendingApplication(null)
      clearPhoto()
    }
  }, [open])

  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview) }, [photoPreview])

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    const typeValid = file.type ? allowedPhotoTypes.has(file.type.toLowerCase()) : allowedPhotoExtensions.test(file.name)
    if (!typeValid || !allowedPhotoExtensions.test(file.name)) {
      setPhotoError(language === 'ta' ? 'JPEG, JPG, PNG அல்லது WebP படத்தை மட்டும் தேர்ந்தெடுக்கவும்.' : 'Please choose a JPEG, JPG, PNG, or WebP image.')
      return
    }
    if (!file.size || file.size > maxPhotoSize) {
      setPhotoError(language === 'ta' ? 'படத்தின் அளவு 5 MB அல்லது அதற்கும் குறைவாக இருக்க வேண்டும்.' : 'Profile photo must be 5 MB or smaller.')
      return
    }
    setPhotoPreview(current => { if (current) URL.revokeObjectURL(current); return URL.createObjectURL(file) })
    setPhotoFile(file)
    setPhotoError('')
    setError('')
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setPhotoError('')
    const formElement = event.currentTarget; const form = new FormData(formElement); const name = String(form.get('name') || '').trim(); const email = String(form.get('email') || '').trim(); const mobile = String(form.get('mobile') || '').trim(); const age = Number(form.get('age')); const city = String(form.get('city') || '').trim(); const occupation = String(form.get('occupation') || '').trim() as 'Student' | 'Working' | 'Retired'
    if (!name || !email || !mobile || !city || !occupation || !age) { setError(language === 'ta' ? 'தேவையான அனைத்து விவரங்களையும் நிரப்புங்கள்.' : 'Please complete all required fields.'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError(language === 'ta' ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடுங்கள்.' : 'Please enter a valid email address.'); return }
    if (!/^[+\d()\s-]{8,16}$/.test(mobile)) { setError(language === 'ta' ? 'சரியான கைபேசி எண்ணை உள்ளிடுங்கள்.' : 'Please enter a valid mobile number.'); return }
    if (age < 11 || age > 110) { setError(language === 'ta' ? 'விண்ணப்பதாரர்கள் 11 வயது அல்லது அதற்கு மேற்பட்டவர்களாக இருக்க வேண்டும்.' : 'Applicants must be 11 or older.'); return }
    setLoading(true); setUploadStage('submitting'); setUploadProgress(0)
    let created: (CreatedMember & { email: string }) | null = pendingApplication && pendingApplication.email.toLowerCase() === email.toLowerCase() ? pendingApplication : null
    try {
      if (!created) {
        const result = await addMember({ name, email, mobile, age, city, occupation })
        created = { ...result, email }
      }
      if (photoFile) {
        if (!created.applicationId) {
          throw new Error(language === 'ta' ? 'படம் பதிவேற்ற விண்ணப்ப அடையாள எண் கிடைக்கவில்லை.' : 'Application created, but no application ID was returned for photo upload.')
        }
        setUploadStage('uploading')
        try {
          await uploadMemberPhoto(created.applicationId, photoFile, created.uploadToken, setUploadProgress)
        } catch (uploadIssue) {
          setPendingApplication(created)
          const detail = uploadIssue instanceof Error ? uploadIssue.message : (language === 'ta' ? 'படத்தைப் பதிவேற்ற முடியவில்லை.' : 'Profile photo upload failed.')
          setPhotoError(language === 'ta'
            ? `உங்கள் விண்ணப்பம் சேமிக்கப்பட்டது, ஆனால் படத்தைப் பதிவேற்ற முடியவில்லை: ${detail} வேறு படத்தைத் தேர்ந்தெடுக்கவும் அல்லது படத்தை நீக்கி மீண்டும் முயற்சிக்கவும்.`
            : `Your application was saved, but uploading your profile photo failed: ${detail} Choose another photo or remove it and resubmit.`)
          return
        }
      }
      setPendingApplication(null)
      setSuccess(true)
      formElement.reset()
      clearPhoto()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : language === 'ta' ? 'விண்ணப்பத்தைச் சமர்ப்பிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.' : 'Could not submit your application. Please try again.')
    } finally {
      setLoading(false)
      setUploadStage('idle')
      setUploadProgress(0)
    }
  }
  return <AnimatePresence>{open && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><motion.section className="member-modal" role="dialog" aria-modal="true" aria-labelledby="join-title" initial={{ opacity: 0, y: 22, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }}><button className="icon-button modal-close" onClick={onClose} aria-label={t.close}><X/></button>{success ? <div className="success-state"><span className="success-icon"><CheckCircle2 size={34}/></span><div className="eyebrow">{language === 'ta' ? 'விண்ணப்பம் பெறப்பட்டது' : 'APPLICATION RECEIVED'}</div><h2 id="join-title">{t.success}</h2><p>{t.pending}. {language === 'ta' ? 'பரிசீலனைக்குப் பின் அறக்கட்டளை உங்களைத் தொடர்புகொள்ளும்.' : 'The trust will contact you after review.'}</p><button className="button button-dark" onClick={onClose}>{t.close}</button></div> : <><div className="eyebrow">ANBINUM · 223/2026</div><h2 id="join-title">{language === 'ta' ? 'அன்பினும் அறக்கட்டளையில் உறுப்பினராக இணையுங்கள்' : 'Become a Member of Anbinum Charitable Trust'}</h2><p className="muted">{language === 'ta' ? 'உங்களைப் போன்றவர்களால் அக்கறையுள்ள சமூகம் தொடங்குகிறது.' : 'A thoughtful community begins with people like you.'}</p><form className="member-form" onSubmit={submit}><div className="form-grid"><label>{t.name}<input name="name" autoComplete="name" required placeholder={language === 'ta' ? 'உங்கள் முழுப் பெயர்' : 'Your full name'}/></label><label>{t.email}<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" onChange={() => setPendingApplication(null)}/></label><label>{t.mobile}<input name="mobile" type="tel" autoComplete="tel" required placeholder="+91 98765 43210"/></label><label>{t.age}<input name="age" type="number" min="11" max="110" required placeholder="11+"/></label><label>{language === 'ta' ? 'தொழில்' : 'Occupation'}<select name="occupation" required defaultValue=""><option value="">{language === 'ta' ? 'தேர்ந்தெடுக்கவும்' : 'Choose occupation'}</option><option value="Student">{language === 'ta' ? 'மாணவர்' : 'Student'}</option><option value="Working">{language === 'ta' ? 'பணிபுரிபவர்' : 'Working'}</option><option value="Retired">{language === 'ta' ? 'ஓய்வுபெற்றவர்' : 'Retired'}</option></select></label><label className="form-wide">{t.cityLabel}<input name="city" required placeholder={language === 'ta' ? 'நகரம், தமிழ்நாடு' : 'City, Tamil Nadu'}/></label><div className="member-photo-field form-wide"><span className="member-photo-label">{language === 'ta' ? 'உங்கள் சுயவிவரப் படத்தைப் பதிவேற்றுக' : 'Upload Your Profile Photo'}</span><input ref={fileInputRef} id="member-photo-input" className="member-photo-input" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" disabled={loading} onChange={handlePhotoChange}/>{photoFile && photoPreview ? <div className="member-photo-preview-card"><img className="member-photo-preview" src={photoPreview} alt={language === 'ta' ? 'தேர்ந்தெடுத்த சுயவிவரப் படம்' : 'Selected profile photo preview'}/><div className="member-photo-meta"><strong title={photoFile.name}>{photoFile.name}</strong><span>{formatFileSize(photoFile.size)}</span><div className="member-photo-actions"><button type="button" className="member-photo-action" disabled={loading} onClick={() => fileInputRef.current?.click()}><RefreshCw size={13}/>{language === 'ta' ? 'மாற்று' : 'Replace'}</button><button type="button" className="member-photo-action member-photo-remove" disabled={loading} onClick={clearPhoto}><Trash2 size={13}/>{language === 'ta' ? 'நீக்கு' : 'Remove'}</button></div></div></div> : <button type="button" className="member-photo-dropzone" disabled={loading} onClick={() => fileInputRef.current?.click()}><span className="member-photo-icon"><Camera size={18}/></span><span className="member-photo-copy"><strong>{language === 'ta' ? 'படத்தைத் தேர்ந்தெடுக்கவும்' : 'Choose a profile photo'}</strong><small>{language === 'ta' ? 'JPEG, JPG, PNG அல்லது WebP · அதிகபட்சம் 5 MB (விருப்பம்)' : 'JPEG, JPG, PNG or WebP · Max 5 MB (optional)'}</small></span></button>}{loading && uploadStage === 'uploading' && <div className="member-upload-progress" role="status" aria-live="polite"><span>{language === 'ta' ? `சுயவிவரப் படம் பதிவேற்றப்படுகிறது… ${uploadProgress}%` : `Uploading profile photo… ${uploadProgress}%`}</span><div className="member-upload-bar"><i style={{ width: `${Math.max(uploadProgress, 8)}%` }}/></div></div>}{photoError && <p className="form-error" role="alert">{photoError}</p>}</div></div>{error && <p className="form-error" role="alert">{error}</p>}<p className="form-note">{language === 'ta' ? 'உங்கள் விண்ணப்பம் பாதுகாப்பாக அனுப்பப்பட்டு, நிர்வாகிகள் பரிசீலிக்கும் வரை நிலுவையில் இருக்கும்.' : 'Your application will be submitted securely and remain pending until the admins review it. If approved, it will be added to the member total.'}</p><button className="button button-dark submit-button" disabled={loading}>{loading ? (uploadStage === 'uploading' ? (language === 'ta' ? 'படத்தைப் பதிவேற்றுகிறது…' : 'Uploading photo…') : (language === 'ta' ? 'சமர்ப்பிக்கிறது…' : 'Submitting…')) : t.submit}<ArrowUpRight size={16}/></button></form></>}</motion.section></motion.div>}</AnimatePresence>
}
