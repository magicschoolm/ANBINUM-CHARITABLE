import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight, ArrowUpRight, HeartPulse, HandHeart, UsersRound, Leaf, Baby, Accessibility, Sprout, Search, X, ChevronLeft, ChevronRight, ShieldCheck, Sparkles, MapPin, Clock3, HeartHandshake, Quote, Mail, Phone, Instagram, MessageCircle, Utensils, GraduationCap, Heart, CheckCircle2, BookOpen, Scale, Trophy, CloudLightning, Palette, BriefcaseBusiness, Plus, Minus } from 'lucide-react'
import { useLanguage } from './context/LanguageContext'
import { useMembers } from './context/MemberContext'
import { useActivities } from './context/ActivityContext'
import { useVolunteers } from './context/VolunteerContext'
import { getPublicVolunteerCount } from './services/volunteerService'
import { RadialBackground } from './components/ui/light-theme-tailwind-css-background-snippet'
import galleryData from './data/gallery.json'
import type { Activity } from './services/activityService'
import founderImage from './assets/initiator-founder.png'

type PageProps = { onJoin: () => void }
const photos = {
  hero: 'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1400&q=90',
  care: 'https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?auto=format&fit=crop&w=1100&q=90',
  education: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1000&q=85',
  healthcare: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1000&q=85',
  women: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1000&q=85',
  food: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1000&q=85'
}
const services = [
  { icon: GraduationCap, en: 'Education support', ta: 'கல்வி ஆதரவு', text: 'Learning resources, guidance and encouragement for a brighter future.', tamil: 'சிறந்த எதிர்காலத்திற்கான கற்றல் வளங்கள், வழிகாட்டுதல் மற்றும் ஊக்கம்.', image: photos.education },
  { icon: HeartPulse, en: 'Healthcare assistance', ta: 'சுகாதார உதவி', text: 'Promoting access to care, health awareness and wellbeing.', tamil: 'சுகாதார சேவைகள், விழிப்புணர்வு மற்றும் நல்வாழ்வை ஊக்குவித்தல்.', image: photos.healthcare },
  { icon: Utensils, en: 'Food & nourishment', ta: 'உணவு மற்றும் ஊட்டச்சத்து', text: 'Supporting food security and nourishment with compassion.', tamil: 'கருணையுடன் உணவுப் பாதுகாப்பையும் ஊட்டச்சத்தையும் ஆதரித்தல்.', image: photos.food },
  { icon: UsersRound, en: 'Women empowerment', ta: 'பெண்கள் முன்னேற்றம்', text: 'Creating opportunities for confidence, skills and independence.', tamil: 'நம்பிக்கை, திறன் மற்றும் சுயநிலைக்கான வாய்ப்புகளை உருவாக்குதல்.', image: photos.women },
  { icon: Baby, en: 'Child welfare', ta: 'குழந்தைகள் நலன்', text: 'Nurturing safe, healthy and opportunity-filled childhoods.', tamil: 'பாதுகாப்பான, ஆரோக்கியமான மற்றும் வாய்ப்புகள் நிறைந்த குழந்தைப் பருவம்.', image: photos.care },
  { icon: Accessibility, en: 'Senior care', ta: 'முதியோர் பராமரிப்பு', text: 'Honouring older adults with companionship, respect and support.', tamil: 'முதியோருக்கு தோழமை, மரியாதை மற்றும் ஆதரவு வழங்குதல்.', image: photos.care },
  { icon: Leaf, en: 'Environmental awareness', ta: 'சுற்றுச்சூழல் விழிப்புணர்வு', text: 'Encouraging care for the natural world we share.', tamil: 'நாம் பகிர்ந்து வாழும் இயற்கை உலகைப் பாதுகாக்க ஊக்குவித்தல்.', image: photos.food },
  { icon: Sprout, en: 'Community development', ta: 'சமூக மேம்பாடு', text: 'Building stronger neighbourhoods through collective action.', tamil: 'கூட்டு முயற்சியால் வலுவான சமூகங்களை உருவாக்குதல்.', image: photos.hero }
]
const volunteerInterestAreas = [
  'Education Development',
  'Medical Care & Healthcare',
  'Health Awareness',
  'Women’s Education & Higher Education Awareness',
  'Legal Protection & Rights',
  'Self-employment & Economic Independence',
  'Disaster Management & Relief',
  'Arts & Culture Preservation',
  'Environmental Protection',
  'Social Development & Welfare Programmes',
  'Social Justice & Legal Awareness',
  'Rural & Sports Development'
]
const missionObjectives = [
  { icon: BookOpen, en: 'Education development, assistance & digital learning', ta: 'கல்வி மேம்பாடு, உதவி மற்றும் டிஜிட்டல் கற்றல்', text: 'Provide educational assistance to poor and underprivileged students; support schools, colleges, libraries and training centres; hold skill-development workshops and career guidance; encourage girls to continue school and pursue higher education with available government scholarships; and provide students with computer and digital education.', tamil: 'ஏழை மற்றும் பின்தங்கிய மாணவர்களுக்குக் கல்வி உதவி வழங்குதல்; பள்ளிகள், கல்லூரிகள், நூலகங்கள் மற்றும் பயிற்சி மையங்களைப் பராமரித்தல்; திறன் மேம்பாட்டுப் பட்டறைகள் மற்றும் வேலைவாய்ப்பு வழிகாட்டுதல் நடத்துதல்; மாணவிகள் பள்ளிக் கல்வியைத் தொடரவும் உயர்கல்வி உதவித்தொகைகள் குறித்து அறியவும் வழிகாட்டுதல்; மாணவர்களுக்கு கணினி மற்றும் டிஜிட்டல் கல்வி வழங்குதல்.', image: photos.education },
  { icon: HeartPulse, en: 'Medical care & blood donation', ta: 'மருத்துவ உதவி மற்றும் இரத்த தானம்', text: 'Conduct free medical camps in rural and hilly areas, including eye, general-health, blood-pressure and diabetes checks, and raise health awareness. Provide medical assistance and life-saving medicines to people who cannot afford them, and organise blood-donation camps and blood-bank coordination.', tamil: 'கிராமப்புறங்கள் மற்றும் மலைப்பகுதிகளில் கண் பரிசோதனை, பொது மருத்துவம், இரத்த அழுத்தம் மற்றும் சர்க்கரை நோய் பரிசோதனைகள் உள்ளிட்ட இலவச மருத்துவ முகாம்களை நடத்தி சுகாதார விழிப்புணர்வு ஏற்படுத்துதல்; மருந்து வாங்க இயலாதவர்களுக்கு மருத்துவ உதவியும் உயிர்காக்கும் மருந்துகளும் வழங்குதல்; இரத்த தான முகாம்கள் மற்றும் இரத்த வங்கி ஒருங்கிணைப்புப் பணிகளை மேற்கொள்ளுதல்.', image: photos.healthcare },
  { icon: Utensils, en: 'Food assistance & Annadhanam', ta: 'உணவு உதவி மற்றும் அன்னதானம்', text: 'Provide food to address hunger and arrange nutritious-food assistance, including Annadhanam, as part of the trust’s stated social-welfare objectives.', tamil: 'பசி மற்றும் பட்டினியைப் போக்க உணவு வழங்குதல்; சமூக நல நோக்கங்களின் ஒரு பகுதியாக அன்னதானம் உள்ளிட்ட சத்தான உணவு உதவிகளை ஏற்பாடு செய்தல்.', image: photos.food },
  { icon: UsersRound, en: 'Women’s education & economic independence', ta: 'பெண்கள் கல்வி மற்றும் பொருளாதார சுயநிலை', text: 'Promote women’s education, continued schooling and higher-education awareness. Support women’s economic independence through self-employment training in tailoring, handicrafts and food preparation, and guidance on bank loans and the benefits of women’s self-help groups.', tamil: 'பெண்களின் கல்வி, பள்ளிப் படிப்பைத் தொடர்தல் மற்றும் உயர்கல்வி குறித்த விழிப்புணர்வை ஊக்குவித்தல்; தையல், கைவினைப் பொருட்கள் மற்றும் உணவு தயாரிப்பு போன்ற சுயதொழில் பயிற்சிகள், வங்கிக் கடன்கள் மற்றும் மகளிர் சுயஉதவிக் குழுக்களின் நன்மைகள் குறித்த வழிகாட்டுதல் மூலம் பெண்களின் பொருளாதார சுயநிலையை ஆதரித்தல்.', image: photos.women },
  { icon: ShieldCheck, en: 'Women’s rights & legal protection', ta: 'பெண்கள் உரிமைகள் மற்றும் சட்டப் பாதுகாப்பு', text: 'Raise awareness of laws addressing violence against women, sexual harassment and dowry-related abuse. Share information on legal protections and helplines for people facing domestic violence, and support women’s legal awareness.', tamil: 'பெண்களுக்கு எதிரான வன்முறை, பாலியல் தொல்லை மற்றும் வரதட்சணைக் கொடுமையைத் தடுக்கும் சட்டங்கள் குறித்து விழிப்புணர்வு ஏற்படுத்துதல்; குடும்ப வன்முறையை எதிர்கொள்பவர்களுக்கான சட்டப் பாதுகாப்புகள் மற்றும் உதவி எண்கள் பற்றிய தகவல்களைப் பகிர்தல்; பெண்களுக்கான சட்ட விழிப்புணர்வை ஆதரித்தல்.', image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1000&q=85' },
  { icon: HandHeart, en: 'Care for children, elders & vulnerable people', ta: 'குழந்தைகள், முதியோர் மற்றும் ஆதரவற்றோர் நலன்', text: 'Support social welfare and poverty alleviation by assisting orphanages, children’s homes and old-age homes. Provide care, food, medical and other necessary assistance to orphaned children, destitute people, older adults, people with chronic illness and persons with disabilities.', tamil: 'சமூக நலன் மற்றும் வறுமை ஒழிப்பின் ஒரு பகுதியாக ஆதரவற்றோர் இல்லங்கள், குழந்தைகள் காப்பகங்கள் மற்றும் முதியோர் இல்லங்களுக்கு உதவி செய்தல்; ஆதரவற்ற குழந்தைகள், ஆதரவற்றோர், முதியவர்கள், நீண்டகால நோயாளிகள் மற்றும் மாற்றுத்திறனாளிகளுக்கு பராமரிப்பு, உணவு, மருத்துவம் உள்ளிட்ட தேவையான உதவிகளை வழங்குதல்.', image: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1000&q=85' },
  { icon: Scale, en: 'Social justice & legal awareness', ta: 'சமூக நீதி மற்றும் சட்ட விழிப்புணர்வு', text: 'Help disadvantaged people understand their rights and government benefits through awareness programmes. Facilitate legal advice and protection for people facing caste-based or economic oppression.', tamil: 'பின்தங்கிய மக்கள் தங்கள் உரிமைகள் மற்றும் அரசு வழங்கும் சலுகைகளை அறிய விழிப்புணர்வு முகாம்கள் நடத்துதல்; சாதி மற்றும் பொருளாதார அடிப்படையிலான ஒடுக்குமுறைகளை எதிர்கொள்பவர்களுக்கு தேவையான சட்ட ஆலோசனையும் பாதுகாப்பும் கிடைக்க உதவுதல்.', image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1000&q=85' },
  { icon: BriefcaseBusiness, en: 'Vocational skills & employment', ta: 'தொழிற்பயிற்சி மற்றும் வேலைவாய்ப்பு', text: 'Offer vocational and skill-development training that can help young people gain employment or pursue self-employment. Provide guidance for self-employment development among rural women and youth.', tamil: 'இளைஞர்கள் வேலைவாய்ப்பு பெறவும் சுயதொழில் மேற்கொள்ளவும் உதவும் தொழில் மற்றும் திறன் மேம்பாட்டுப் பயிற்சிகளை வழங்குதல்; கிராமப்புற பெண்கள் மற்றும் இளைஞர்களின் சுயதொழில் வளர்ச்சிக்கு வழிகாட்டுதல்.', image: 'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1000&q=85' },
  { icon: Trophy, en: 'Rural development & youth sports', ta: 'கிராமப்புற மேம்பாடு மற்றும் இளைஞர் விளையாட்டு', text: 'Help rural young people demonstrate their abilities through sports competitions and access to sports equipment. Organise public-awareness meetings and work toward basic facilities for communities, as stated in the trust objectives.', tamil: 'கிராமப்புற இளைஞர்களின் திறமைகளை வெளிக்கொணர விளையாட்டுப் போட்டிகள் நடத்தி விளையாட்டு உபகரணங்கள் வழங்குதல்; பொதுமக்களுக்கான விழிப்புணர்வுக் கூட்டங்களை ஏற்பாடு செய்து, சமூகங்களுக்குத் தேவையான அடிப்படை வசதிகளுக்காகச் செயல்படுதல்.', image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1000&q=85' },
  { icon: CloudLightning, en: 'Disaster relief & rehabilitation', ta: 'பேரிடர் நிவாரணம் மற்றும் மறுவாழ்வு', text: 'Provide relief supplies to people affected by floods, earthquakes, cyclones and other natural disasters, and help rehabilitate and restore affected areas.', tamil: 'வெள்ளம், நிலநடுக்கம், புயல் உள்ளிட்ட இயற்கைப் பேரிடர்களால் பாதிக்கப்பட்ட மக்களுக்கு நிவாரணப் பொருட்களை வழங்குதல்; பாதிக்கப்பட்ட பகுதிகளைச் சீரமைத்து மறுவாழ்வு பெற உதவுதல்.', image: 'https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=1000&q=85' },
  { icon: Sprout, en: 'Environmental protection & farmer awareness', ta: 'சுற்றுச்சூழல் பாதுகாப்பு மற்றும் விவசாயிகள் விழிப்புணர்வு', text: 'Plant saplings, protect water bodies and raise environmental awareness. Inform and encourage farmers about natural farming.', tamil: 'மரக்கன்றுகள் நடுதல், நீர்நிலைகளைப் பாதுகாத்தல் மற்றும் சுற்றுச்சூழல் விழிப்புணர்வு ஏற்படுத்துதல்; இயற்கை விவசாயம் குறித்து விவசாயிகளுக்கு விழிப்புணர்வு ஏற்படுத்துதல்.', image: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1000&q=85' },
  { icon: Palette, en: 'Arts, culture & language', ta: 'கலை, பண்பாடு மற்றும் மொழி', text: 'Protect and promote traditional arts, culture and language as part of the trust’s stated objectives.', tamil: 'பாரம்பரியக் கலைகள், பண்பாடு மற்றும் மொழியைப் பாதுகாத்து வளர்த்தல்.', image: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1000&q=85' }
]
const reveal = { hidden: { opacity:  0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: .55, ease: 'easeOut' as const } } }
function Eyebrow({ children }: { children: string }) { return <div className="eyebrow"><span/>{children}</div> }
function SectionHeading({ eyebrow, title, text, center = false }: { eyebrow: string; title: string; text?: string; center?: boolean }) { return <div className={`section-heading ${center ? 'center' : ''}`}><Eyebrow>{eyebrow}</Eyebrow><h2>{title}</h2>{text && <p>{text}</p>}</div> }
function PageHero({ eyebrow, title, text, children, className = '' }: { eyebrow: string; title: string; text: string; children?: ReactNode; className?: string }) { return <section className={`page-hero ${className}`}><div className="container"><div className="page-hero-copy"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{text}</p></div>{children && <div className="page-hero-side">{children}</div>}</div><span className="page-hero-orb"/></section> }
function ImageCard({ image, title, tag }: { image: string; title: string; tag?: string }) { return <div className="image-card">{image && <img src={image} alt={title} loading="lazy"/>}<div className="image-card-overlay">{tag && <span>{tag}</span>}<h3>{title}</h3></div></div> }

export function HomePage({ onJoin }: PageProps) {
  const { t, language } = useLanguage(); const { approvedMembers, publicMembersReady } = useMembers()
  const { activities, ready: activitiesReady, error: activitiesError } = useActivities()
  const items = language === 'ta' ? ['அன்புடன் சேவை', 'கண்ணியத்துடன் வளர்ச்சி', 'ஒன்றிணைந்து நம்பிக்கை'] : ['Service with love', 'Growth with dignity', 'Hope, together']
  return <>
    <section className="hero"><RadialBackground/><div className="hero-grain"/><div className="container hero-layout"><motion.div className="hero-copy" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: .1 } } }}><motion.div variants={reveal}><Eyebrow>{t.eyebrow}</Eyebrow></motion.div><motion.p className="hero-kicker" variants={reveal}>{t.heroKicker}</motion.p><motion.h1 className={language === 'ta' ? 'hero-title-tamil' : undefined} variants={reveal}>{t.heroTitle.split(',').length > 1 ? <>{t.heroTitle.split(',')[0]},<br/><em>{t.heroTitle.split(',').slice(1).join(',')}</em></> : t.heroTitle}</motion.h1><motion.p className="hero-description" variants={reveal}>{t.heroText}</motion.p><motion.div className="hero-buttons" variants={reveal}><button onClick={onJoin} className="button button-dark">{t.join}<ArrowUpRight size={17}/></button><Link to="/activities" className="button button-outline">{t.explore}<ArrowRight size={16}/></Link></motion.div><motion.div className="registration-pill" variants={reveal}><ShieldCheck size={16}/>{t.registered}</motion.div></motion.div><motion.div className="hero-visual" initial={{ opacity: 0, scale: .96, x: 14 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ duration: .8, delay: .2 }}><div className="hero-photo"><img src={photos.hero} alt="Volunteers working together — illustrative image"/><div className="photo-caption"><span className="caption-icon"><Heart size={16}/></span><span><strong>{language === 'ta' ? 'அன்புடன் சேவை' : 'Care that connects'}</strong><small>{language === 'ta' ? 'ஒன்றிணைந்து மாற்றத்தை உருவாக்குவோம்' : 'Building a brighter tomorrow'}</small></span></div></div><div className={`float-note float-note-top ${language === 'ta' ? 'float-note-tamil' : ''}`}><UsersRound size={17}/><span>{language === 'ta' ? `${approvedMembers.length} உறுப்பினர்கள்` : `${approvedMembers.length} ${approvedMembers.length === 1 ? 'member has' : 'members have'} joined our trust.`}</span></div><div className="float-note float-note-bottom"><div className="avatar-stack"><i>A</i><i>♥</i><i>+</i></div><span>{language === 'ta' ? 'சமூகத்தில் இணைவீர்' : 'Join our community'}</span></div></motion.div></div><a className="scroll-cue" href="#mission-preview"><span>{language === 'ta' ? 'மேலும் அறிய' : 'Scroll to discover'}</span><ArrowDown size={14}/></a><div className="hero-bottom container"><span>01 — 03</span><div>{items.map(item => <span key={item}>{item}</span>)}</div></div></section>
        <section className="section voices-section"><div className="container voices-inner"><Quote size={28}/><Eyebrow>{language === 'ta' ? 'அன்புடைமை · குறள் 72' : 'THIRUKKURAL · COUPLET 72'}</Eyebrow><h2 lang={language}>{language === 'ta' ? '“அன்பிலார் எல்லாம் தமக்குரியார் அன்புடையார் என்பும் உரியர் பிறர்க்கு.”' : '“Those that love not live only for themselves; as to those that love, they will give their very bones for helping others.”'}</h2><p className="voices-kural-translation" lang={language === 'ta' ? 'en' : 'ta'}>{language === 'ta' ? 'Those that love not live only for themselves; as to those that love, they will give their very bones for helping others.' : 'அன்பிலார் எல்லாம் தமக்குரியார் அன்புடையார் என்பும் உரியர் பிறர்க்கு.'}</p><p className="voices-kural-credit">{language === 'ta' ? 'ஆங்கில மொழிபெயர்ப்பு: செம்மொழித் தமிழாய்வு மத்திய நிறுவனம்' : 'English translation: Central Institute of Classical Tamil'}</p></div></section>
        <section id="mission-preview" className="section mission-preview"><div className="container"><div className="section-row"><SectionHeading eyebrow={t.eyebrow} title={t.mission} text={t.missionText}/><Link to="/mission" className="button button-outline">{t.seeMission}<ArrowRight size={16}/></Link></div><div className="service-strip">{services.slice(0, 4).map((item, i) => <motion.article className="service-card" key={item.en} variants={reveal} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ delay: i * .06 }}><div className="service-icon"><item.icon size={21}/></div><div><span>0{i + 1}</span><h3>{language === 'ta' ? item.ta : item.en}</h3><p>{language === 'ta' ? item.tamil : item.text}</p></div><ArrowUpRight className="service-arrow" size={17}/></motion.article>)}</div></div></section>
        <section className="section impact-section"><div className="container impact-layout"><div><Eyebrow>{language === 'ta' ? 'சமூக வலிமை' : 'THE POWER OF COMMUNITY'}</Eyebrow><h2>{t.members}</h2><p>{t.membersText}</p></div><div className="impact-metrics"><div><strong>{publicMembersReady ? approvedMembers.length : '—'}</strong><span>{language === 'ta' ? 'மொத்த அறக்கட்டளை உறுப்பினர்கள்' : 'Total trust members'}</span></div><div><strong>{approvedMembers.length}</strong><span>{language === 'ta' ? 'ஒப்புதல் பெற்றவர்கள்' : 'Approved members'}</span></div><div><strong>{new Set(approvedMembers.map(member => member.city).filter(Boolean)).size}</strong><span>{language === 'ta' ? 'நகரங்கள்' : 'Cities represented'}</span></div></div></div></section>
        <section className="section activities-preview"><div className="container"><div className="section-row"><SectionHeading eyebrow={language === 'ta' ? 'எங்கள் முயற்சிகள்' : 'OUR INITIATIVES'} title={t.activities} text={t.activitiesText}/><Link to="/activities" className="text-link">{language === 'ta' ? 'அனைத்தையும் பாருங்கள்' : 'View all activities'}<ArrowRight size={16}/></Link></div>{!activitiesReady ? <p className="empty-state" role="status">Loading activities…</p> : activitiesError ? <p className="empty-state" role="alert">{activitiesError}</p> : <div className="activity-grid">{activities.slice(0, 2).map(a => <Link className="activity-card" to={`/activities/${a.id}`} key={a.id}><ImageCard image={a.images[0]?.imageUrl || ''} title={a.title} tag={language === 'ta' ? 'செயல்பாடு' : a.category}/><div className="activity-meta"><span><MapPin size={14}/>{a.location}</span><span><Clock3 size={14}/>{a.date}</span></div><p>{a.description}</p><span className="text-link">{t.learn}<ArrowRight size={15}/></span></Link>)}</div>}</div></section>
    <section className="section gallery-preview"><div className="container"><div className="section-row"><SectionHeading eyebrow={language === 'ta' ? 'புகைப்படத் தொகுப்பு' : 'A LOOK INSIDE'} title={t.gallery}/><Link to="/gallery" className="text-link">{language === 'ta' ? 'தொகுப்பைப் பாருங்கள்' : 'Explore gallery'}<ArrowRight size={16}/></Link></div><div className="gallery-preview-grid">{galleryData.slice(0, 3).map((item, i) => <Link to="/gallery" key={item.id} className={`gallery-thumb gallery-thumb-${i}`}><img src={item.image} alt={language === 'ta' ? 'விளக்கத்திற்கான மாதிரி படம்' : item.alt} loading="lazy"/><span>{language === 'ta' ? 'மாதிரி படம்' : 'Illustrative sample image'}</span></Link>)}</div></div></section>
    <section className="section volunteer-band"><div className="container volunteer-band-content"><div><Eyebrow>{language === 'ta' ? 'உங்கள் நேரத்தைப் பகிருங்கள்' : 'YOUR TIME CAN MATTER'}</Eyebrow><h2>{t.volunteer}</h2><p>{t.volunteerText}</p></div><Link className="button button-light" to="/volunteer">{language === 'ta' ? 'தன்னார்வலராக இணையுங்கள்' : 'Become a volunteer'}<ArrowUpRight size={16}/></Link><span className="band-decoration"><HandHeart size={150}/></span></div></section>
        <CTA onJoin={onJoin}/>
  </>
}

const aboutObjectives = [
  { ta: 'கல்வி மேம்பாடு', en: 'Education Development', tamil: 'ஏழை மற்றும் பின்தங்கிய மாணவர்களுக்குக் கல்வி உதவி வழங்குதல்; பள்ளிகள், கல்லூரிகள், நூலகங்கள் மற்றும் பயிற்சி மையங்களைப் பராமரித்தல்; திறன் மேம்பாட்டுப் பட்டறைகள் மற்றும் வேலைவாய்ப்பு வழிகாட்டுதல் நடத்துதல். மாணவர்களுக்கு கணினி மற்றும் டிஜிட்டல் கல்வி வழங்குதலும் இந்த நோக்கங்களில் அடங்கும்.', english: 'Provide educational assistance to poor and underprivileged students; maintain schools, colleges, libraries and training centres; conduct skill-development workshops and employment guidance; and provide students with computer and digital education.' },
  { ta: 'மருத்துவம் மற்றும் சுகாதாரம்', en: 'Medical Care & Healthcare', tamil: 'கிராமப்புறங்கள் மற்றும் மலைப்பகுதிகளில் கண் பரிசோதனை, பொது மருத்துவப் பரிசோதனை, இரத்த அழுத்தம் மற்றும் சர்க்கரை நோய் பரிசோதனைகள் உள்ளிட்ட இலவச மருத்துவ முகாம்களை நடத்துதல். மருந்து வாங்க இயலாதவர்களுக்கு மருத்துவ உதவியும் உயிர்காக்கும் மருந்துகளும் வழங்குதல்; இரத்த தான முகாம்களை நடத்தி இரத்த வங்கி உதவிப் பணிகளை ஒருங்கிணைத்தல்.', english: 'Conduct free medical camps in rural and hilly areas, including eye examinations, general medical checks, blood-pressure checks and diabetes screening. Provide medical assistance and life-saving medicines to people unable to afford them; conduct blood-donation camps and coordinate blood-bank support.' },
  { ta: 'சுகாதார விழிப்புணர்வு', en: 'Health Awareness', tamil: 'சுகாதார விழிப்புணர்வுடன் சமூக நலன் மற்றும் வறுமை ஒழிப்புப் பணிகளை முன்னெடுத்தல். ஆதரவற்றோர், முதியவர்கள், நீண்டகால நோயாளிகள் மற்றும் மாற்றுத்திறனாளிகளுக்கு உதவி செய்தல்; பசி மற்றும் பட்டினியைப் போக்க சத்தான உணவு மற்றும் அன்னதானம் வழங்குதல்.', english: 'Promote health awareness alongside social welfare and poverty alleviation. Assist destitute people, older adults, people with chronic illness and persons with disabilities; provide nutritious food and Annadhanam to address hunger.' },
  { ta: 'பெண்கல்வி மற்றும் உயர்கல்வி விழிப்புணர்வு', en: 'Women’s Education & Higher Education Awareness', tamil: 'பெண்களுக்கு கல்வி அளிப்பது ஒரு குடும்பத்திற்கே கல்வி அளிப்பதற்குச் சமம் என்பதைப் பெற்றோர்களுக்கும் கிராமப்புற மக்களுக்கும் எடுத்துரைத்தல். மாணவிகள் பள்ளிக் கல்வியை இடைநிறுத்துவதைத் தவிர்க்கவும், உயர்கல்வி மற்றும் அரசு உதவித்தொகைகள் குறித்து விழிப்புணர்வு ஏற்படுத்தவும் செயல்படுதல்.', english: 'Explain to parents and rural communities that educating a woman is like educating a family. Encourage girls to continue school and raise awareness of higher education and available government scholarships.' },
  { ta: 'சட்டப் பாதுகாப்பு மற்றும் உரிமைகள்', en: 'Legal Protection & Rights', tamil: 'பெண்களுக்கு எதிரான வன்முறை, பாலியல் தொல்லை மற்றும் வரதட்சணைக் கொடுமையைத் தடுக்கும் சட்டங்கள் குறித்து விழிப்புணர்வு ஏற்படுத்துதல். குடும்ப வன்முறையை எதிர்கொள்பவர்களுக்கான சட்டப் பாதுகாப்புகள் மற்றும் உதவி எண்கள் பற்றிய தகவல்களைப் பகிர்ந்து, பெண்களின் பாதுகாப்பு மற்றும் சட்ட உதவி குறித்த விழிப்புணர்வை ஆதரித்தல்.', english: 'Raise awareness of laws addressing violence against women, sexual harassment and dowry-related abuse. Share information about legal protections and helplines for people facing domestic violence, and support awareness of women’s safety and legal assistance.' },
  { ta: 'சுயதொழில் மற்றும் பொருளாதார சுதந்திரம்', en: 'Self-employment & Economic Independence', tamil: 'பெண்கள் பொருளாதார ரீதியாகச் சுயமாக இயங்குவதன் அவசியத்தை வலியுறுத்துதல். தையல், கைவினைப் பொருட்கள் தயாரித்தல், உணவு தயாரித்தல் போன்ற சுயதொழில் பயிற்சிகள், வங்கிக் கடன்கள் மற்றும் மகளிர் சுயஉதவிக் குழுக்களின் நன்மைகள் குறித்து வழிகாட்டுதல்.', english: 'Promote women’s economic independence. Provide guidance on self-employment training in tailoring, handicrafts and food preparation, and on bank loans and the benefits of women’s self-help groups.' },
  { ta: 'பேரிடர் மேலாண்மை மற்றும் நிவாரணம்', en: 'Disaster Management & Relief', tamil: 'வெள்ளம், நிலநடுக்கம், புயல் போன்ற இயற்கைப் பேரிடர்களால் பாதிக்கப்பட்ட மக்களுக்கு நிவாரணப் பொருட்களை வழங்குதல்; பாதிக்கப்பட்ட பகுதிகளைச் சீரமைத்து மறுவாழ்வு பெற உதவுதல்.', english: 'Provide relief supplies to people affected by floods, earthquakes, cyclones and other natural disasters; help rehabilitate and restore affected areas.' },
  { ta: 'கலை, பண்பாடு பாதுகாத்தல்', en: 'Arts & Culture Preservation', tamil: 'பாரம்பரியக் கலைகள், பண்பாடு மற்றும் மொழியைப் பாதுகாத்து வளர்த்தல்.', english: 'Protect and promote traditional arts, culture and language.' },
  { ta: 'சுற்றுச்சூழல் பாதுகாப்பு', en: 'Environmental Protection', tamil: 'மரக்கன்றுகள் நடுதல், நீர்நிலைகளைப் பாதுகாத்தல் மற்றும் சுற்றுச்சூழல் விழிப்புணர்வு ஏற்படுத்துதல். விவசாயிகளுக்கு இயற்கை விவசாயம் குறித்து விழிப்புணர்வு வழங்குதல்.', english: 'Plant saplings, protect water bodies and raise environmental awareness. Raise farmers’ awareness of natural farming.' },
  { ta: 'சமூக மேம்பாடு மற்றும் நலத்திட்டங்கள்', en: 'Social Development & Welfare Programmes', tamil: 'ஆதரவற்றோர் இல்லங்கள், முதியோர் இல்லங்கள் மற்றும் குழந்தைகள் காப்பகங்களுக்குத் தேவையான உதவிகளைச் செய்தல். ஆதரவற்ற குழந்தைகளின் ஊட்டச்சத்து நலன், முதியோரின் மருத்துவம், உணவு மற்றும் பராமரிப்பு, மாற்றுத்திறனாளிகளுக்கான உதவி ஆகியவற்றை ஆதரித்தல்; கிராமப்புற பெண்கள் மற்றும் இளைஞர்களின் சுயதொழில் வளர்ச்சிக்கு வழிகாட்டுதல்; இளைஞர்களுக்கு வேலைவாய்ப்பை நோக்கிய தொழிற்பயிற்சி வழங்குதல்.', english: 'Assist homes for destitute people, older adults and children. Support orphaned children’s nutrition, older people’s medical, food and care needs, and assistance for persons with disabilities; guide self-employment development among rural women and youth and provide vocational training to help young people pursue employment.' },
  { ta: 'சமூக நீதி மற்றும் சட்ட விழிப்புணர்வு', en: 'Social Justice & Legal Awareness', tamil: 'பின்தங்கிய மக்கள் தங்கள் உரிமைகள் மற்றும் அரசு வழங்கும் சலுகைகளை அறிய விழிப்புணர்வு முகாம்கள் நடத்துதல். சாதி மற்றும் பொருளாதார அடிப்படையிலான ஒடுக்குமுறைகளை எதிர்கொள்பவர்களுக்கு தேவையான சட்ட ஆலோசனையும் பாதுகாப்பும் கிடைக்க உதவுதல்.', english: 'Conduct awareness programmes so disadvantaged people understand their rights and government benefits. Help people facing caste-based and economic oppression obtain necessary legal advice and protection.' },
  { ta: 'கிராமப்புறம் மற்றும் விளையாட்டு மேம்பாடு', en: 'Rural & Sports Development', tamil: 'கிராமப்புற இளைஞர்களின் திறமைகளை வெளிக்கொணர விளையாட்டுப் போட்டிகள் நடத்தி விளையாட்டு உபகரணங்கள் வழங்குதல். பொதுமக்களுக்குத் தேவையான அடிப்படை வசதிகள் மற்றும் விழிப்புணர்வுக் கூட்டங்களை ஏற்பாடு செய்தல்.', english: 'Conduct sports competitions to showcase rural young people’s abilities and provide sports equipment. Arrange basic facilities needed by the public and organise awareness meetings.' }
]

function AboutObjectivesSection() {
  const { language } = useLanguage()
  const ta = language === 'ta'
  const [expandedObjective, setExpandedObjective] = useState<number | null>(null)

  return <section className="section about-objectives-section" aria-labelledby="about-objectives-title"><div className="container"><div className="about-objectives-heading"><Eyebrow>{ta ? 'அறக்கட்டளையின் நோக்கங்கள்' : 'OUR GUIDING OBJECTIVES'}</Eyebrow><h2 id="about-objectives-title">{ta ? 'எங்கள் நோக்கங்கள்' : 'Our Objectives'}</h2></div><div className="about-objectives-list">{aboutObjectives.map((objective, index) => { const expanded = expandedObjective === index; const number = String(index + 1).padStart(2, '0'); const triggerId = `about-objective-trigger-${number}`; const panelId = `about-objective-panel-${number}`; return <article className={`about-objective ${expanded ? 'is-expanded' : ''}`} key={objective.en}><h3 className="about-objective-heading"><button type="button" id={triggerId} className="about-objective-trigger" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpandedObjective(current => current === index ? null : index)}><span className="about-objective-number">{number}</span><span className="about-objective-titles"><span lang={language}>{ta ? objective.ta : objective.en}</span></span><span className="about-objective-icon" aria-hidden="true">{expanded ? <Minus size={19}/> : <Plus size={19}/>}</span></button></h3><div id={panelId} className={`about-objective-panel ${expanded ? 'is-open' : ''}`} role="region" aria-labelledby={triggerId} aria-hidden={!expanded}><div className="about-objective-panel-inner"><p className="about-objective-description" lang={language}>{ta ? objective.tamil : objective.english}</p></div></div></article> })}</div></div></section>
}

export function AboutPage({ onJoin }: PageProps) {
  const { t, language } = useLanguage(); const ta = language === 'ta'; const prefersReducedMotion = useReducedMotion()
  return <><PageHero className="about-page-hero" eyebrow={ta ? 'எங்களைப் பற்றி' : 'OUR STORY'} title={ta ? 'அன்பு வழிநடத்தும் சேவை.' : 'A trust built around the simple power of care.'} text={t.aboutText}><div className="registration-number about-hero-badge"><ShieldCheck size={24}/><span>REG. NO.</span><strong>223/2026</strong><small>Tamil Nadu Government</small></div></PageHero><section className="section about-story-section"><div className="container story-unified"><div className="story-unified-copy"><Eyebrow>{ta ? 'எங்கள் கதை' : 'WHY WE BEGAN'}</Eyebrow><h2>{ta ? 'அன்பு செயலில் வெளிப்படும் போது.' : 'A little care can change the shape of a life.'}</h2><p>{ta ? 'ஒவ்வொருவருக்கும் மரியாதையும் வாய்ப்பும் கிடைக்க வேண்டும் என்ற நம்பிக்கையுடன் அன்பினும் அறக்கட்டளை தொடங்கப்பட்டது. சமூகத்துடன் இணைந்து, பொறுப்புடன் சேவை செய்யும் பாதையை உருவாக்குகிறோம்.' : 'Anbinum Charitable Trust began with the belief that every person deserves dignity and opportunity. We are creating a way for people to come together, listen to communities and serve with care.'}</p><p>{ta ? 'இது சமூகத்துடன் சேர்ந்து உருவாகும் பயணம். எங்கள் நோக்கம் தெளிவானது: அன்பை அர்த்தமுள்ள செயலாக மாற்றுவது.' : 'This is a journey we will shape alongside the communities we hope to serve. Our purpose is clear: turn compassion into meaningful action.'}</p><button className="button button-dark" onClick={onJoin}>{t.join}<ArrowUpRight size={16}/></button></div><motion.article className="founder-profile editorial-founder" initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .2 }} transition={{ duration: prefersReducedMotion ? 0 : .65, ease: 'easeOut' }}><div className="founder-portrait-frame"><img className="founder-photo" src={founderImage} alt="S. Jerrin Mathew"/></div><div className="founder-details"><span>{ta ? "தொடக்குநர் / நிறுவனர்" : "INITIATOR / FOUNDER"}</span><h3>S. Jerrin Mathew</h3><p>B.Sc. Electronics</p><div className="founder-contact"><a href="tel:+916380691783"><Phone size={15}/>+91 63806 91783</a><a href="https://www.instagram.com/anbinum" target="_blank" rel="noreferrer"><Instagram size={15}/>Instagram</a></div></div></motion.article></div></section><AboutObjectivesSection/><section className="section values-section"><div className="container"><SectionHeading eyebrow={ta ? 'எங்கள் வழிகாட்டும் மதிப்புகள்' : 'WHAT GUIDES US'} title={ta ? 'எங்கள் ஒவ்வொரு செயலிலும் அன்பு.' : 'The values behind every step.'}/><div className="value-grid">{[{ icon: Heart, en: 'Compassion', ta: 'கருணை', text: 'We listen first and meet people with kindness.' }, { icon: ShieldCheck, en: 'Dignity', ta: 'கண்ணியம்', text: 'We respect the voice, choice and worth of every person.' }, { icon: UsersRound, en: 'Togetherness', ta: 'ஒற்றுமை', text: 'We believe lasting change grows through shared effort.' }, { icon: Sparkles, en: 'Integrity', ta: 'நேர்மை', text: 'We act with transparency, responsibility and care.' }].map(({ icon: Icon, en, ta: tamil, text }) => <article className="value-card" key={en}><Icon size={23}/><h3>{ta ? tamil : en}</h3><p>{ta ? 'நம்பிக்கையுடனும் பொறுப்புடனும் செயல்படுகிறோம்.' : text}</p></article>)}</div></div></section><CTA onJoin={onJoin}/></>
}

export function MissionPage({ onJoin }: PageProps) {
  const { language } = useLanguage()
  const ta = language === 'ta'
  const intro = ta
    ? 'அறக்கட்டளையின் அதிகாரப்பூர்வ நோக்கங்கள் கல்வி, சுகாதாரம், வாழ்வாதாரம், சமூக நலன் மற்றும் சமூக மேம்பாட்டை உள்ளடக்குகின்றன.'
    : 'The trust’s official objectives cover education, healthcare, livelihoods, social welfare and community development.'


  return <><PageHero eyebrow={ta ? 'எங்கள் நோக்கம்' : 'OUR MISSION'} title={ta ? 'நம்பிக்கையுடன் வாழ்வதற்கான வாய்ப்புகள்.' : 'A more caring community starts with us.'} text={intro}/><section className="section"><div className="container"><div className="service-grid mission-objective-grid">{missionObjectives.map((objective, index) => { const Icon = objective.icon; return <motion.article className="service-feature mission-objective" key={objective.en} variants={reveal} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ delay: (index % 3) * .04 }}><div className="service-feature-image mission-objective-image"><img src={objective.image} alt={`${ta ? objective.ta : objective.en} — ${ta ? 'விளக்கப் படம்' : 'illustrative image'}`} loading="lazy"/><span>{String(index + 1).padStart(2, '0')}</span></div><div className="service-feature-copy mission-objective-copy"><Icon size={23}/><h3><span>{ta ? objective.ta : objective.en}</span><small lang={ta ? 'en' : 'ta'}>{ta ? objective.en : objective.ta}</small></h3><p>{ta ? objective.tamil : objective.text}</p><button onClick={onJoin} className="text-link">{ta ? 'இணையுங்கள்' : 'Get involved'}<ArrowRight size={15}/></button></div></motion.article> })}</div></div></section><CTA onJoin={onJoin}/></>
}
export function ActivitiesPage() {
  const { t, language } = useLanguage(); const { activities, ready, error, getActivity, refreshActivities } = useActivities(); const ta = language === 'ta'
  const { activityId } = useParams<{ activityId: string }>()
  const [category, setCategory] = useState('All'); const [search, setSearch] = useState('')
  const [detail, setDetail] = useState<Activity | null>(null)
  const [detailReady, setDetailReady] = useState(false)
  const [detailError, setDetailError] = useState('')
  const categories = ['All', ...new Set(activities.map(activity => activity.category))]
  const filtered = activities.filter(activity => (category === 'All' || activity.category === category) && `${activity.title} ${activity.description} ${activity.location}`.toLowerCase().includes(search.toLowerCase()))
  useEffect(() => {
    if (!activityId) return
    let active = true
    setDetail(null)
    setDetailReady(false)
    setDetailError('')
    getActivity(Number(activityId)).then(activity => { if (active) setDetail(activity) })
      .catch(issue => { if (active) setDetailError(issue instanceof Error ? issue.message : 'Unable to load this activity.') })
      .finally(() => { if (active) setDetailReady(true) })
    return () => { active = false }
  }, [activityId, getActivity])
  if (activityId) {
    if (!detailReady) return <div className="container activity-page-state" role="status">Loading activity…</div>
    if (detailError || !detail) return <div className="container activity-page-state" role="alert"><h2>Activity unavailable</h2><p>{detailError || 'This activity could not be found.'}</p><Link className="text-link" to="/activities">Back to activities<ArrowRight size={15}/></Link></div>
    return <ActivityArticlePage activity={detail}/>
  }
  return <><PageHero eyebrow={ta ? 'செயல்பாடுகள்' : 'OUR ACTIVITIES'} title={ta ? 'அக்கறை செயலில்.' : 'Care, put into action.'} text={t.activitiesText}/><section className="section"><div className="container"><div className="filter-bar"><div className="search-field"><Search size={17}/><input aria-label={t.search} placeholder={t.search} value={search} onChange={event => setSearch(event.target.value)}/></div><div className="filter-chips">{categories.map(item => <button className={category === item ? 'filter-chip selected' : 'filter-chip'} key={item} onClick={() => setCategory(item)}>{item === 'All' ? t.all : item}</button>)}</div></div>{!ready ? <p className="empty-state" role="status">Loading activities…</p> : error ? <div className="empty-state" role="alert"><p>{error}</p><button className="text-link" type="button" onClick={() => void refreshActivities()}>Try again</button></div> : <><div className="activity-grid activity-grid-large">{filtered.map(activity => <ActivityCard key={activity.id} activity={activity}/>)}</div>{filtered.length === 0 && <p className="empty-state">{ta ? 'செயல்பாடுகள் எதுவும் கிடைக்கவில்லை.' : 'No activities match that search.'}</p>}</>}</div></section></>
}

function ActivityArticlePage({ activity }: { activity: Activity }) {
  const { t } = useLanguage()
  return <><PageHero eyebrow={activity.category} title={activity.title} text={`${activity.location} · ${activity.date}`}/><section className="section activity-article-section"><article className="container activity-article"><Link className="activity-back-link" to="/activities"><ArrowRight size={15}/>All activities</Link><ActivityCarousel key={activity.id} activity={activity}/><div className="activity-article-copy"><div className="eyebrow"><span/>{activity.category}</div><h2>{activity.title}</h2><div className="activity-meta"><span><MapPin size={14}/>{activity.location}</span><span><Clock3 size={14}/>{activity.date}</span></div><p>{activity.description}</p><Link className="text-link" to="/activities">{t.activities}<ArrowRight size={15}/></Link></div></article></section></>
}

function ActivityCarousel({ activity }: { activity: Activity }) {
  const [slide, setSlide] = useState(0); const images = activity.images.length ? activity.images : []
  useEffect(() => { if (images.length < 2) return; const timer = window.setInterval(() => setSlide(index => (index + 1) % images.length), 3000); return () => window.clearInterval(timer) }, [images.length])
  if (!images.length) return <div className="activity-carousel-empty">No images</div>
  const move = (step: number) => setSlide(index => (index + step + images.length) % images.length)
  return <div className="activity-carousel"><img key={slide} src={images[slide].imageUrl} alt={`${activity.title} ${slide + 1}`}/>{images.length > 1 && <button className="activity-slide-button previous" aria-label="Previous image" onClick={() => move(-1)}><ChevronLeft/></button>}</div>
}

function ActivityCard({ activity }: { activity: Activity }) {
  const [slide, setSlide] = useState(0); const images = activity.images.length ? activity.images : []
  useEffect(() => { if (images.length < 2) return; const timer = window.setInterval(() => setSlide(index => (index + 1) % images.length), 3000); return () => window.clearInterval(timer) }, [images.length])
  const move = (step: number) => setSlide(index => (index + step + images.length) % images.length)
  return <article className="activity-card"><div className="activity-carousel">{images.length > 0 && <img key={slide} src={images[slide].imageUrl} alt={`${activity.title} ${slide + 1}`}/>}<div className="activity-card-title"><span>{activity.category}</span></div>{images.length > 1 && <button className="activity-slide-button previous" aria-label="Previous image" onClick={() => move(-1)}><ChevronLeft/></button>}</div><div className="activity-card-copy"><div className="activity-meta"><span><MapPin size={14}/>{activity.location}</span><span><Clock3 size={14}/>{activity.date}</span></div><h2><Link to={`/activities/${activity.id}`}>{activity.title}</Link></h2><p>{activity.description}</p><Link className="text-link" to={`/activities/${activity.id}`}>Read full story<ArrowRight size={15}/></Link></div></article>
}

export function GalleryPage() { const { t, language } = useLanguage(); const ta = language === 'ta'; const [category, setCategory] = useState('All'); const [index, setIndex] = useState(-1); const categories = ['All', ...new Set(galleryData.map(g => g.category))]; const filtered = galleryData.filter(g => category === 'All' || g.category === category); const current = filtered[index]
  const move = (direction: number) => setIndex(i => (i + direction + filtered.length) % filtered.length)
  return <><PageHero eyebrow={ta ? 'புகைப்படத் தொகுப்பு' : 'A LOOK INSIDE'} title={ta ? 'நம்பிக்கையின் சிறு தருணங்கள்.' : 'Moments that bring us together.'} text={ta ? 'சமூகத்தில் அன்பும் அக்கறையும் பகிரப்படும் தருணங்கள்.' : 'A collection of moments, community and shared purpose.'}/><section className="section"><div className="container"><div className="filter-chips gallery-filters">{categories.map(c => <button className={category === c ? 'filter-chip selected' : 'filter-chip'} key={c} onClick={() => { setCategory(c); setIndex(-1) }}>{c === 'All' ? t.all : c}</button>)}</div><div className="gallery-grid">{filtered.map((item, i) => <button className={`gallery-item gallery-item-${i % 3}`} key={item.id} onClick={() => setIndex(i)}><img src={item.image} alt={ta ? 'விளக்கத்திற்கான மாதிரி படம்' : item.alt} loading="lazy"/><span className="gallery-item-caption"><small>{ta ? 'விளக்கப் படம்' : 'Illustrative image'}</small><strong>{ta ? 'அன்பு பகிரும் தருணங்கள்' : item.title}</strong></span></button>)}</div></div></section>{current && <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image viewer"><button className="icon-button lightbox-close" onClick={() => setIndex(-1)} aria-label={t.close}><X/></button><button className="icon-button lightbox-prev" onClick={() => move(-1)} aria-label="Previous image"><ChevronLeft/></button><figure className="lightbox-figure"><img src={current.image} alt={current.alt}/><figcaption>{ta ? 'விளக்கத்திற்கான மாதிரி படம்' : current.alt}</figcaption></figure><button className="icon-button lightbox-next" onClick={() => move(1)} aria-label="Next image"><ChevronRight/></button></div>}</>
}

export function MembersPage({ onJoin }: PageProps) {
  const { t, language } = useLanguage()
  const { approvedMembers, publicMembersReady, publicMembersError, refreshPublicMembers } = useMembers()
  const ta = language === 'ta'
  const [volunteerCount, setVolunteerCount] = useState<number | null>(null)
  useEffect(() => {
    let active = true
    getPublicVolunteerCount().then(count => { if (active) setVolunteerCount(count) }).catch(() => { if (active) setVolunteerCount(null) })
    return () => { active = false }
  }, [])
  return <><PageHero eyebrow={ta ? 'எங்கள் சமூகம்' : 'OUR COMMUNITY'} title={t.members} text={t.membersText}/><section className="section"><div className="container"><div className="member-stats"><div><strong>{publicMembersReady && !publicMembersError ? approvedMembers.length : '—'}</strong><span>{ta ? 'மொத்த அறக்கட்டளை உறுப்பினர்கள்' : 'Total trust members'}</span></div><div><strong>{publicMembersReady && !publicMembersError ? new Set(approvedMembers.map(member => member.city).filter(Boolean)).size : '—'}</strong><span>{ta ? 'நகரங்கள்' : 'Cities represented'}</span></div><div><strong>{volunteerCount ?? '—'}</strong><span>{ta ? 'தன்னார்வலர்கள்' : 'Volunteers'}</span></div></div>{publicMembersError && <p className="form-error" role="alert">{publicMembersError}<button className="text-link" type="button" onClick={() => void refreshPublicMembers()}>{ta ? 'மீண்டும் முயற்சிக்கவும்' : 'Try again'}</button></p>}<div className="center-cta"><button className="button button-dark" onClick={onJoin}>{t.join}<ArrowUpRight size={16}/></button></div></div></section></>
}

export function VolunteerPage() {
  const { t, language } = useLanguage()
  const ta = language === 'ta'
  const { addVolunteer } = useVolunteers()
  const submissionLock = useRef(false)
  const [submitted, setSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submissionLock.current) return
    submissionLock.current = true
    setIsSubmitting(true)
    setError('')

    const form = event.currentTarget
    const formData = new FormData(form)
    const fullName = String(formData.get('name') || '').trim()
    const email = String(formData.get('email') || '').trim()
    const mobile = String(formData.get('mobile') || '').trim()
    const city = String(formData.get('city') || '').trim()
    const occupation = String(formData.get('occupation') || '').trim() as 'Student' | 'Working' | 'Retired'
    const preferredActivities = formData.getAll('interest').map(value => String(value).trim()).filter(Boolean).join(', ')
    const selectedAvailability = String(formData.get('availability') || '').trim()
    const message = String(formData.get('message') || '').trim()
    const mobileDigits = mobile.replace(/\D/g, '')

    if (!fullName || !email || !mobile || !city || !occupation || !preferredActivities || !selectedAvailability) {
      setError(ta ? 'தேவையான அனைத்து புலங்களையும் நிரப்பவும்.' : 'Please complete all required fields.')
      submissionLock.current = false
      setIsSubmitting(false)
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(ta ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடுங்கள்.' : 'Please enter a valid email address.')
      submissionLock.current = false
      setIsSubmitting(false)
      return
    }
    if (!/^[+\d()\s-]+$/.test(mobile) || mobileDigits.length < 7 || mobileDigits.length > 15) {
      setError(ta ? 'சரியான கைபேசி எண்ணை உள்ளிடுங்கள்.' : 'Please enter a valid mobile number.')
      submissionLock.current = false
      setIsSubmitting(false)
      return
    }
    try {
      await addVolunteer({ fullName, email, mobile, city, occupation, availability: [selectedAvailability], preferredActivities, message })
      form.reset()
      setSubmitted(true)
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : ta ? 'பதிவைச் சேமிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.' : 'We could not save your registration. Please try again.')
    } finally {
      submissionLock.current = false
      setIsSubmitting(false)
    }
  }

  return <><PageHero eyebrow={ta ? 'தன்னார்வலர்' : 'VOLUNTEER WITH US'} title={t.volunteer} text={t.volunteerText}/><section className="section form-page-section"><div className="container form-page-grid"><div><Eyebrow>{ta ? 'உங்கள் பங்களிப்பு' : 'BRING WHAT YOU CAN'}</Eyebrow><h2>{ta ? 'நேரமும் அக்கறையும் அர்த்தமுள்ளவை.' : 'Your time, skills and care can make a difference.'}</h2><p>{ta ? 'உங்களுக்கு விருப்பமான துறைகள் மற்றும் கிடைக்கும் நேரத்தைப் பகிருங்கள். உங்கள் ஆர்வத்தைப் பெற்றபின் அறக்கட்டளை தொடர்புகொள்ளும்.' : 'Tell us what you care about and how you might like to help. The trust will contact you after receiving your interest.'}</p><div className="form-assurances"><span><HeartHandshake/> {ta ? 'உங்கள் திறன்களுக்கு ஏற்ற பணி' : 'Find a role that fits your skills'}</span><span><ShieldCheck/> {ta ? 'உங்கள் விவரங்கள் தனிப்பட்டவை' : 'Your details stay private'}</span></div></div><div className="form-panel">{submitted ? <div className="success-state inline-success"><span className="success-icon"><CheckCircle2/></span><h2>{ta ? 'நன்றி! உங்கள் பதிவு சேமிக்கப்பட்டது.' : 'Thank you. Your registration has been saved.'}</h2><p>{ta ? 'உங்கள் விண்ணப்பம் நிலுவையில் உள்ளது. அறக்கட்டளை நிர்வாகக் குழு அதை மதிப்பாய்வு செய்யும்.' : 'Your application is pending review by the trust administrators.'}</p><button className="button button-outline" onClick={() => setSubmitted(false)}>{ta ? 'மற்றொரு விண்ணப்பம்' : 'Submit another registration'}</button></div> : <form className="stack-form" onSubmit={submit} noValidate><h3>{ta ? 'தன்னார்வலர் ஆர்வப் படிவம்' : 'Volunteer interest form'}</h3><label>{t.name}<input name="name" required placeholder={t.nameLabel}/></label><div className="form-grid"><label>{t.email}<input name="email" type="email" required placeholder="you@example.com"/></label><label>{t.mobile}<input name="mobile" type="tel" required placeholder="+91 98765 43210"/></label><label>{t.cityLabel}<input name="city" required/></label><label>{ta ? 'தொழில்' : 'Occupation'}<select name="occupation" required defaultValue=""><option value="">{ta ? 'தேர்ந்தெடுக்கவும்' : 'Choose occupation'}</option><option value="Student">{ta ? 'மாணவர்' : 'Student'}</option><option value="Working">{ta ? 'பணிபுரிபவர்' : 'Working'}</option><option value="Retired">{ta ? 'ஓய்வுபெற்றவர்' : 'Retired'}</option></select></label><fieldset className="volunteer-interest-fieldset form-wide"><legend>{t.interests}</legend><div className="volunteer-interest-options">{volunteerInterestAreas.map(area => <label className="volunteer-interest-option" key={area}><input type="checkbox" name="interest" value={area}/><span>{area}</span></label>)}</div></fieldset></div><label>{t.availability}<select name="availability" required><option value="">{ta ? 'தேர்ந்தெடுக்கவும்' : 'Choose availability'}</option><option value="Weekdays">{ta ? 'வார நாட்கள்' : 'Weekdays'}</option><option value="Weekends">{ta ? 'வார இறுதி' : 'Weekends'}</option><option value="Flexible">{ta ? 'நெகிழ்வான நேரம்' : 'Flexible'}</option></select></label><label>{t.message}<textarea name="message" rows={4} placeholder={ta ? 'உங்களைப் பற்றி மேலும் பகிருங்கள்' : 'Tell us a little about yourself'} /></label>{error && <p className="form-error" role="alert">{error}</p>}<p className="form-note">{ta ? 'உங்கள் விண்ணப்பம் அறக்கட்டளையின் பாதுகாப்பான சேவையகத்திற்கு அனுப்பப்படும்.' : 'Your application will be sent securely to the trust.'}</p><button className="button button-dark" type="submit" disabled={isSubmitting}>{isSubmitting ? (ta ? 'சேமிக்கிறது…' : 'Saving…') : <>{ta ? 'ஆர்வத்தைச் சமர்ப்பிக்கவும்' : 'Submit interest'}<ArrowUpRight size={16}/></>}</button></form>}</div></div></section></>
}

export function DonatePage() {
  const { t, language } = useLanguage()
  const ta = language === 'ta'
  return <><PageHero eyebrow={ta ? 'நன்கொடை' : 'SUPPORT THE MISSION'} title={ta ? 'அன்பான ஆதரவு மாற்றத்தை உருவாக்கும்.' : 'Your generosity can help care grow.'} text={ta ? 'நன்கொடை விவரங்கள் அறக்கட்டளையால் உறுதிப்படுத்தப்படும் வரை இங்கு இடைக்கால தகவல்கள் மட்டுமே காட்டப்படும்.' : 'Donation details will be shared once confirmed by the trust. We do not accept or process payments on this website.'}/><section className="section"><div className="container donate-layout"><div className="donate-intro"><Eyebrow>{ta ? 'உங்கள் ஆதரவு' : 'WHY GIVE'}</Eyebrow><h2>{ta ? 'ஒவ்வொரு பங்களிப்பும் நம்பிக்கையை வளர்க்கும்.' : 'Every contribution can help possibility take root.'}</h2><p>{ta ? 'நன்கொடைகள், உறுதிப்படுத்தப்பட்ட திட்டங்களுக்கு ஆதரவளிக்க உதவலாம். திட்டங்கள் மற்றும் பயன்பாட்டு விவரங்கள் அறக்கட்டளையால் வழங்கப்பட்டு உறுதிசெய்யப்படும்.' : 'Donations may support verified trust programmes as they develop. Programme details and the use of funds will be confirmed by the trust.'}</p><div className="donation-areas">{services.slice(0, 4).map(service => <span key={service.en}><service.icon size={17}/>{ta ? service.ta : service.en}</span>)}</div><p className="note-line">{t.sample} · {ta ? 'முன்மொழியப்பட்ட ஆதரவு துறைகள்.' : 'Proposed areas of support.'}</p></div><div className="donation-details"><div className="donation-detail-card"><div className="donation-card-icon"><Heart size={21}/></div><div className="eyebrow">BANK TRANSFER</div><h3>{ta ? 'வங்கி விவரங்கள்' : 'Bank details'}</h3><p>{ta ? 'வங்கி கணக்கு மற்றும் IFSC விவரங்கள் அறக்கட்டளையால் வழங்கப்பட்டு உறுதிசெய்யப்படும்.' : 'Account name, number, IFSC and bank branch will be added after confirmation from the trust.'}</p><span className="placeholder-tag">{t.placeholder}</span></div><div className="donation-detail-card"><div className="donation-card-icon"><HandHeart size={21}/></div><div className="eyebrow">UPI / QR</div><h3>{ta ? 'டிஜிட்டல் நன்கொடை' : 'Digital giving'}</h3><p>{ta ? 'அதிகாரப்பூர்வ UPI ID மற்றும் QR குறியீடு உறுதிசெய்யப்படும் வரை வழங்கப்படாது.' : 'An official UPI ID and QR code will be provided once confirmed. No payment is collected here.'}</p><span className="placeholder-tag">{t.placeholder}</span></div></div></div><div className="container legal-note"><ShieldCheck size={20}/><p>{ta ? '80G / 12A பதிவு, வரிவிலக்கு அல்லது நன்கொடை ரசீது தொடர்பான எந்தக் கூற்றும் இங்கே செய்யப்படவில்லை. நன்கொடை அளிப்பதற்கு முன் அறக்கட்டளையுடன் விவரங்களை உறுதிசெய்யவும்.' : 'No claims are made here about 80G or 12A approval, tax deductibility or donation receipts. Please confirm details directly with the trust before giving.'}</p></div></section></>
}

export function ContactPage() {
  const { t, language } = useLanguage()
  const ta = language === 'ta'
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') || '').trim()
    const email = String(formData.get('email') || '').trim()
    const mobile = String(formData.get('mobile') || '').trim()
    const subject = String(formData.get('subject') || '').trim()
    const messageText = String(formData.get('message') || '').trim()
    const mobileDigits = mobile.replace(/\D/g, '')

    if (!name || !email || !mobile || !subject || !messageText) {
      setError(ta ? 'அனைத்து புலங்களையும் நிரப்பவும்.' : 'Please complete all required fields.')
      setNotice('')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(ta ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடுங்கள்.' : 'Please enter a valid email address.')
      setNotice('')
      return
    }
    if (!/^[+\d()\s-]+$/.test(mobile) || mobileDigits.length < 7 || mobileDigits.length > 15) {
      setError(ta ? 'சரியான கைபேசி எண்ணை உள்ளிடுங்கள்.' : 'Please enter a valid mobile number.')
      setNotice('')
      return
    }

    const whatsappMessage = [
      'New Contact Enquiry – Anbinum Charitable Trust',
      '',
      `Name: ${name}`,
      '',
      `Email: ${email}`,
      '',
      `Mobile: ${mobile}`,
      '',
      `Subject: ${subject}`,
      '',
      'Message:',
      messageText,
      '',
      'Sent through: Anbinum Trust Website'
    ].join('\n')
    const whatsappUrl = `https://wa.me/916380691783?text=${encodeURIComponent(whatsappMessage)}`

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer')
    setError('')
    setNotice(ta
      ? 'WhatsApp திறக்கப்பட வேண்டும். அங்கு செய்தியைப் பார்த்து Send என்பதை அழுத்தி அனுப்புங்கள். திறக்காவிட்டால், உங்கள் விவரங்கள் இந்தப் படிவத்தில் உள்ளன.'
      : 'WhatsApp should open with your message. Review it there and press Send. If it did not open, your details are still in this form.')
    setIsSubmitting(true)
    window.setTimeout(() => setIsSubmitting(false), 1500)
  }

  return <><PageHero eyebrow={ta ? 'தொடர்பு' : 'GET IN TOUCH'} title={t.contact} text={t.contactText}/><section className="section form-page-section"><div className="container contact-grid"><div className="contact-info"><Eyebrow>{ta ? 'உரையாடுவோம்' : 'WE’RE HERE TO LISTEN'}</Eyebrow><h2>{ta ? 'அன்புடன் தொடர்பு கொள்ளுங்கள்.' : 'We’d love to hear from you.'}</h2><p>{ta ? 'கீழே உள்ள விவரங்கள் மூலம் எங்களைத் தொடர்புகொள்ளுங்கள்.' : 'Contact us using the details below.'}</p><div className="contact-channels"><div className="contact-channel"><Mail/><div><small>EMAIL</small><a href="mailto:anbinum.charity@gmail.com">anbinum.charity@gmail.com</a></div></div><span className="contact-channel-divider" aria-hidden="true">|</span><div className="contact-channel"><MessageCircle/><div><small>WHATSAPP</small><a href="https://whatsapp.com/channel/0029VbEdzXxHFxOvKxbjmJ2w" target="_blank" rel="noreferrer">Open WhatsApp channel</a></div></div></div><div className="map-embed"><iframe src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d244.88384055118894!2d76.92947870001377!3d10.87684440725383!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2sin!4v1796182494770!5m2!1sen!2sin" width="600" height="450" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" title="Anbinum Trust location"/></div></div><div className="form-panel"><form className="stack-form" onSubmit={submit} noValidate><h3>{ta ? 'எங்களுக்கு எழுதுங்கள்' : 'Send us a message'}</h3><label>{t.name}<input name="name" required placeholder={t.nameLabel}/></label><div className="form-grid"><label>{t.email}<input name="email" type="email" required placeholder="you@example.com"/></label><label>{t.mobile}<input name="mobile" type="tel" required placeholder="+91 98765 43210"/></label></div><label>{t.subject}<input name="subject" required/></label><label>{t.message}<textarea name="message" rows={5} required/></label>{error && <p className="form-error" role="alert">{error}</p>}<p className="form-note">{ta ? 'WhatsApp-இல் முன் நிரப்பப்பட்ட செய்தி திறக்கும்; அனுப்ப அங்கு Send என்பதை நீங்களே அழுத்த வேண்டும்.' : 'This opens a prefilled WhatsApp message. You must press Send in WhatsApp to send it.'}</p>{notice && <p className="form-note whatsapp-notice" role="status" aria-live="polite">{notice}</p>}<button className="button button-dark" type="submit" disabled={isSubmitting}>{isSubmitting ? (ta ? 'WhatsApp திறக்கிறது…' : 'Opening WhatsApp…') : <>{t.send}<ArrowUpRight size={16}/></>}</button></form></div></div></section></>
}
export function PrivacyPage() { const { language } = useLanguage(); const ta = language === 'ta'; return <><PageHero eyebrow={ta ? 'தனியுரிமை' : 'YOUR PRIVACY'} title={ta ? 'தனியுரிமை கொள்கை' : 'Privacy policy'} text={ta ? 'உங்கள் தகவல்கள் இந்த இணையதளத்தில் எவ்வாறு கையாளப்படுகின்றன என்பதை அறியுங்கள்.' : 'A clear note on how this website handles information you choose to share.'}/><section className="section"><div className="container privacy-copy"><h2>{ta ? 'தற்போதைய சேமிப்பு' : 'Browser storage'}</h2><p>{ta ? 'இந்த ஆரம்ப இணையதள பதிப்பு உறுப்பினர் விண்ணப்பங்கள், தன்னார்வலர் ஆர்வம் மற்றும் தொடர்பு படிவங்களை உங்கள் சாதனத்தின் உள்ளூர் சேமிப்பில் வைக்கிறது. இந்தத் தகவல் அறக்கட்டளைக்கு அனுப்பப்படாது.' : 'This initial website stores membership applications, volunteer interest and contact form responses in local browser storage. These submissions are not transmitted to the trust or to a server.'}</p><h2>{ta ? 'சுயவிவரப் படங்கள்' : 'Profile images'}</h2><p>{ta ? 'உறுப்பினர் படங்கள் பதிவேற்றும்போது தற்காலிகமாக முன்னோட்டமாக மட்டும் காட்டப்படும்; அவை உலாவியில் சேமிக்கப்படாது.' : 'Profile images are displayed only as a temporary preview when selected. They are not persisted in browser storage.'}</p><h2>{ta ? 'உங்கள் கட்டுப்பாடு' : 'Your control'}</h2><p>{ta ? 'உலாவி அமைப்புகளில் உள்ளூர் இணையதளத் தரவை நீக்குவதன் மூலம் சேமிக்கப்பட்ட தகவல்களை அகற்றலாம்.' : 'You can remove locally stored information by clearing this website’s data in your browser settings.'}</p><p className="note-line">{ta ? 'சேவையக சேமிப்பு மற்றும் தரவு பாதுகாப்பு நடைமுறைகள் அமைக்கப்பட்ட பின் இந்தக் கொள்கை புதுப்பிக்கப்பட வேண்டும்.' : 'This policy should be updated when server storage and the trust’s data handling practices are established.'}</p></div></section></> }

export function NotFoundPage() { const { language } = useLanguage(); return <div className="not-found"><Eyebrow>404</Eyebrow><h1>{language === 'ta' ? 'இந்தப் பக்கம் கிடைக்கவில்லை.' : 'We couldn’t find that page.'}</h1><Link to="/" className="button button-dark">{language === 'ta' ? 'முகப்புக்குச் செல்லுங்கள்' : 'Return home'}<ArrowRight size={16}/></Link></div> }

function CTA({ onJoin }: PageProps) { const { t, language } = useLanguage(); return <section className="section final-cta"><div className="container final-cta-card"><div className="cta-stamp"><Heart size={24}/></div><Eyebrow>{language === 'ta' ? 'சேர்ந்து செயல்படுவோம்' : 'YOUR KINDNESS CAN TRAVEL FAR'}</Eyebrow><h2>{t.cta}</h2><p>{t.ctaText}</p><div><button className="button button-light" onClick={onJoin}>{t.join}<ArrowUpRight size={16}/></button><Link className="button button-clear" to="/contact">{t.contact}<ArrowRight size={16}/></Link></div></div></section> }
