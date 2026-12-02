import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X, ArrowUpRight, Camera, CheckCircle2, Phone } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { useMembers } from '../context/MemberContext'
import trustLogo from '../assets/logo/anbinum_logo.jpeg'

const navItems = [{ path: '/', labelIndex: 0 }, { path: '/mission', labelIndex: 2 }, { path: '/activities', labelIndex: 3 }, { path: '/gallery', labelIndex: 4 }, { path: '/members', labelIndex: 5 }, { path: '/volunteer', labelIndex: 6 }, { path: '/about', labelIndex: 1 }, { path: '/contact', labelIndex: 7 }]
export function Brand({ light = false }: { light?: boolean }) { return <Link to="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="Anbinum Charitable Trust home"><img className="brand-logo" src={trustLogo} alt="Anbinum Charitable Trust logo"/></Link> }
export function Navbar({ onJoin }: { onJoin: () => void }) {
  const { language, setLanguage, t } = useLanguage()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => { const handler = () => setScrolled(window.scrollY > 32); window.addEventListener('scroll', handler); return () => window.removeEventListener('scroll', handler) }, [])
  useEffect(() => setOpen(false), [location.pathname])
  return <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${language === 'ta' ? 'is-tamil' : ''}`}><div className="nav-shell"><Brand /><nav className="desktop-nav" aria-label="Main navigation">{navItems.map(({ path, labelIndex }) => <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>{t.nav[labelIndex]}</NavLink>)}</nav><div className="nav-actions"><button className="language-toggle" onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')} aria-label="Switch language">{language === 'en' ? 'தமிழ்' : 'EN'}</button><button className="button button-dark nav-join" onClick={onJoin}>{t.join}<ArrowUpRight size={15}/></button><button className="icon-button mobile-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close navigation' : 'Open navigation'}>{open ? <X/> : <Menu/>}</button></div></div><AnimatePresence>{open && <motion.nav className="mobile-nav" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} aria-label="Mobile navigation">{navItems.map(({ path, labelIndex }) => <NavLink key={path} to={path} end={path === '/'}>{t.nav[labelIndex]}<ArrowUpRight size={15}/></NavLink>)}<button className="button button-dark" onClick={onJoin}>{t.join}</button></motion.nav>}</AnimatePresence></header>
}
export function Footer({ onJoin }: { onJoin: () => void }) {
  const { t } = useLanguage()
  return <footer className="site-footer"><div className="footer-top"><div className="footer-brand-block"><Brand light/><p>{t.footer}.<br/>{t.intro}</p></div><div><h4>Explore</h4><div className="footer-links"><Link to="/about">{t.nav[1]}</Link><Link to="/mission">{t.nav[2]}</Link><Link to="/activities">{t.nav[3]}</Link><Link to="/gallery">{t.nav[4]}</Link></div></div><div><h4>Get involved</h4><div className="footer-links"><Link to="/members">{t.nav[5]}</Link><Link to="/volunteer">{t.nav[6]}</Link><Link to="/donate">{t.donate}</Link><Link to="/contact">{t.nav[7]}</Link></div></div><div className="footer-join"><div className="eyebrow">REGISTRATION</div><h4>Tamil Nadu · 223/2026</h4><button className="button button-gold" onClick={onJoin}>{t.join}<ArrowUpRight size={15}/></button><div className="footer-social-icons" aria-label="Social media"><a href="https://whatsapp.com/channel/0029VbEdzXxHFxOvKxbjmJ2w" target="_blank" rel="noopener noreferrer" aria-label="Anbinum WhatsApp channel" title="WhatsApp channel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.3 11.7a8.3 8.3 0 0 1-12.2 7.3L4 20l1.1-4a8.3 8.3 0 1 1 15.2-4.3Z"/><path d="M8.1 7.4c-.2.5-.4 1-.4 1.6 0 2.8 3.6 6.4 6.4 6.4.6 0 1.1-.2 1.6-.4l-1.9-1.9-1.3.7c-1.5-.7-2.5-1.7-3.2-3.2l.7-1.3-1.9-1.9Z"/></svg></a><a href="https://www.instagram.com/anbinum/" target="_blank" rel="noopener noreferrer" aria-label="Anbinum on Instagram" title="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5"/><circle cx="12" cy="12" r="4"/><circle className="footer-instagram-dot" cx="17.8" cy="6.4" r=".9"/></svg></a><a href="tel:+916380691783" aria-label="Call Anbinum Trust at +91 63806 91783" title="Call +91 63806 91783"><Phone size={25} aria-hidden="true"/></a></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Anbinum Charitable Trust</span><Link to="/privacy">Privacy policy</Link><span>{t.registered}</span></div></footer>
}

async function compressMemberPhoto(file: File): Promise<string> {
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read the image.'))
    reader.readAsDataURL(file)
  })
  const image = new Image()
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('Could not load the image.'))
    image.src = source
  })
  const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not process the image.')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', .78)
}

type MemberModalProps = { open: boolean; onClose: () => void }
export function MemberModal({ open, onClose }: MemberModalProps) {
  const { language, t } = useLanguage(); const { addMember, isDuplicate } = useMembers()
  const [photo, setPhoto] = useState(''); const [error, setError] = useState(''); const [success, setSuccess] = useState(false); const [loading, setLoading] = useState(false); const [publicDisplayConsent, setPublicDisplayConsent] = useState(false)
  useEffect(() => { if (!open) { setError(''); setSuccess(false); setPhoto('') } }, [open])
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError('')
    const formElement = event.currentTarget; const form = new FormData(formElement); const name = String(form.get('name') || '').trim(); const email = String(form.get('email') || '').trim(); const mobile = String(form.get('mobile') || '').trim(); const age = Number(form.get('age')); const city = String(form.get('city') || '').trim()
    if (!name || !email || !mobile || !city || !age) { setError(language === 'ta' ? 'தேவையான அனைத்து விவரங்களையும் நிரப்புங்கள்.' : 'Please complete all required fields.'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError(language === 'ta' ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடுங்கள்.' : 'Please enter a valid email address.'); return }
    if (!/^[+\d()\s-]{8,16}$/.test(mobile)) { setError(language === 'ta' ? 'சரியான கைபேசி எண்ணை உள்ளிடுங்கள்.' : 'Please enter a valid mobile number.'); return }
    if (age < 18 || age > 110) { setError(language === 'ta' ? 'விண்ணப்பதாரர்கள் 18 வயது அல்லது அதற்கு மேற்பட்டவர்களாக இருக்க வேண்டும்.' : 'Applicants must be 18 or older.'); return }
    if (isDuplicate(email, mobile)) { setError(language === 'ta' ? 'இந்த மின்னஞ்சல் அல்லது கைபேசி எண்ணில் விண்ணப்பம் ஏற்கனவே உள்ளது.' : 'An application with this email or mobile number already exists.'); return }
    setLoading(true); window.setTimeout(() => { addMember({ name, email, mobile, age, city, photo, publicDisplay: publicDisplayConsent }); setLoading(false); setSuccess(true); formElement.reset(); setPhoto(''); setPublicDisplayConsent(false) }, 450)
  }
  return <AnimatePresence>{open && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><motion.section className="member-modal" role="dialog" aria-modal="true" aria-labelledby="join-title" initial={{ opacity: 0, y: 22, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }}><button className="icon-button modal-close" onClick={onClose} aria-label={t.close}><X/></button>{success ? <div className="success-state"><span className="success-icon"><CheckCircle2 size={34}/></span><div className="eyebrow">{language === 'ta' ? 'விண்ணப்பம் பெறப்பட்டது' : 'APPLICATION RECEIVED'}</div><h2 id="join-title">{t.success}</h2><p>{t.pending}. {language === 'ta' ? 'பரிசீலனைக்குப் பின் அறக்கட்டளை உங்களைத் தொடர்புகொள்ளும்.' : 'The trust will contact you after review.'}</p><button className="button button-dark" onClick={onClose}>{t.close}</button></div> : <><div className="eyebrow">ANBINUM · 223/2026</div><h2 id="join-title">{language === 'ta' ? 'அன்பினும் அறக்கட்டளையில் உறுப்பினராக இணையுங்கள்' : 'Become a Member of Anbinum Charitable Trust'}</h2><p className="muted">{language === 'ta' ? 'உங்களைப் போன்றவர்களால் அக்கறையுள்ள சமூகம் தொடங்குகிறது.' : 'A thoughtful community begins with people like you.'}</p><form className="member-form" onSubmit={submit}><label className="photo-upload"><input type="file" accept="image/*" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) { setError(language === 'ta' ? '2 MB-க்குக் குறைவான படத்தைத் தேர்ந்தெடுக்கவும்.' : 'Choose an image smaller than 2 MB.'); return }; setError(''); try { setPhoto(await compressMemberPhoto(file)) } catch { setError(language === 'ta' ? 'இந்தப் படத்தைச் செயலாக்க முடியவில்லை.' : 'Could not process this photo. Choose another image.') } }}/>{photo ? <img src={photo} alt={language === 'ta' ? 'தேர்ந்தெடுத்த சுயவிவரப் பட முன்னோட்டம்' : 'Selected profile preview'}/> : <><Camera size={19}/><span>{t.photo}</span></>}<small>{language === 'ta' ? 'அதிகபட்சம் 2 MB · விண்ணப்பத்துடன் சேமிக்கப்படும்' : 'Max 2 MB · saved with application'}</small></label><div className="form-grid"><label>{t.name}<input name="name" autoComplete="name" required placeholder={language === 'ta' ? 'உங்கள் முழுப் பெயர்' : 'Your full name'}/></label><label>{t.email}<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label><label>{t.mobile}<input name="mobile" type="tel" autoComplete="tel" required placeholder="+91 98765 43210"/></label><label>{t.age}<input name="age" type="number" min="18" max="110" required placeholder="18+"/></label><label className="form-wide">{t.cityLabel}<input name="city" required placeholder={language === 'ta' ? 'நகரம், தமிழ்நாடு' : 'City, Tamil Nadu'}/></label></div>{error && <p className="form-error" role="alert">{error}</p>}<p className="form-note">{language === 'ta' ? 'விண்ணப்பம் இந்த உலாவியில் சேமிக்கப்படும். புகைப்படம் சுருக்கப்பட்டு சேமிக்கப்படும்; உங்கள் ஒப்புதலும் நிர்வாக அனுமதியும் இருந்தால் மட்டுமே பொதுவில் காட்டப்படும்.' : 'Applications are stored in this browser. Photos are resized and saved, and appear publicly only with your consent after admin approval.'}</p><button className="button button-dark submit-button" disabled={loading}>{loading ? (language === 'ta' ? 'சமர்ப்பிக்கிறது…' : 'Submitting…') : t.submit}<ArrowUpRight size={16}/></button></form></>}</motion.section></motion.div>}</AnimatePresence>
}
