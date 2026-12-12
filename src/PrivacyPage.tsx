import { useLanguage } from './context/LanguageContext'

type PrivacySection = { title: string; paragraphs: string[]; items?: string[] }

export function PrivacyPage() {
  const { language } = useLanguage()
  const ta = language === 'ta'
  const sections: PrivacySection[] = ta ? [
    {
      title: 'நாங்கள் பெறும் தகவல்கள்',
      paragraphs: ['நீங்கள் சமர்ப்பிக்கும் தகவல்கள் எந்தப் படிவத்தைப் பயன்படுத்துகிறீர்கள் என்பதற்கேற்ப மாறுபடும்.'],
      items: [
        'உறுப்பினர் விண்ணப்பம்: பெயர், மின்னஞ்சல், கைபேசி எண், வயது, தொழில் மற்றும் நகரம்.',
        'தன்னார்வலர் பதிவு: பெயர், தொடர்பு விவரங்கள், நகரம், தொழில், விருப்பப் பணிகள், கிடைக்கும் நேரம் மற்றும் செய்தி.',
        'இரத்த தானதாரர் பதிவு: பெயர், தொடர்பு விவரங்கள், இரத்த வகை, இருப்பிடம், கடைசி தான தேதி, கிடைக்கும் நிலை மற்றும் தொடர்பு ஒப்புதல்.',
        'இரத்தத் தேவை: நோயாளியின் பெயர், கோருநரின் தொடர்பு விவரங்கள், இரத்த வகை, தேவையான அலகுகள், மருத்துவமனை, இருப்பிடம் மற்றும் தேவையான தேதி.'
      ]
    },
    {
      title: 'தகவல்கள் எவ்வாறு பயன்படுத்தப்படும்',
      paragraphs: ['விண்ணப்பங்கள் மற்றும் இரத்தத் தேவைகளைப் பரிசீலிக்கவும், உங்களைத் தொடர்புகொள்ளவும், மாவட்ட வாரியாக இரத்தத் தானதாரர் கிடைப்பை எண்ணிக்கையாகக் காட்டவும் இந்தத் தகவல்கள் பயன்படுத்தப்படுகின்றன. நிர்வாக Push அறிவிப்புகள் பொதுவான செய்திகளை மட்டுமே கொண்டிருக்கும்; விண்ணப்பதாரரின் தனிப்பட்ட விவரங்கள் அதில் சேர்க்கப்படாது.']
    },
    {
      title: 'அணுகல் மற்றும் பகிர்வு',
      paragraphs: ['சமர்ப்பிக்கப்பட்ட விண்ணப்பங்களை அங்கீகரிக்கப்பட்ட அறக்கட்டளை நிர்வாகிகளும் இணையதளத்தை இயக்கத் தேவையான தொழில்நுட்ப சேவை வழங்குநர்களும் மட்டுமே கையாளுவர். தகவல்கள் அறப்பணி மற்றும் சமூக நல நோக்கங்களுக்காகவும் உங்கள் கோரிக்கைகளுக்கு பதிலளிக்கவும் மட்டுமே பயன்படுத்தப்படும். தனிப்பட்ட தகவல்கள் விற்கப்படவோ, விளம்பரம் அல்லது வணிக நோக்கத்திற்குப் பயன்படுத்தப்படவோ, தொடர்பில்லாத நிறுவனங்களுடன் பகிரப்படவோ மாட்டாது. தளத்தை இயக்கத் தேவையான சேவை வழங்குநர்கள் மட்டுமே குறைந்தபட்ச தேவைக்கேற்ப தகவலை செயலாக்கலாம். பொது இரத்தத் தேடலில் தானதாரர்களின் பெயர், கைபேசி எண் அல்லது மின்னஞ்சல் காட்டப்படாது; கிடைப்பின் எண்ணிக்கை மட்டுமே காட்டப்படும்.']
    },
    {
      title: 'WhatsApp தொடர்புப் படிவம்',
      paragraphs: ['தொடர்பு படிவம் முன் நிரப்பப்பட்ட WhatsApp செய்தியைத் திறக்கும். அனுப்புவதற்கு முன் செய்தியை நீங்கள் சரிபார்த்து WhatsApp-இல் Send என்பதை அழுத்த வேண்டும். அனுப்பப்பட்ட பின், WhatsApp அந்தச் செய்தியைத் தனது தனியுரிமைக் கொள்கையின்படி கையாளும்.']
    },
    {
      title: 'நிர்வாக அமர்வுகள் மற்றும் அறிவிப்புகள்',
      paragraphs: ['நிர்வாகப் பகுதியில் உள்நுழைய பாதுகாப்பான HTTP-only அமர்வு குக்கீ பயன்படுத்தப்படுகிறது. உலாவி அறிவிப்புகளை அனுமதித்தால், அந்த நிர்வாகச் சாதனத்திற்கான Push subscription நிர்வாகக் கணக்குடன் சேமிக்கப்படும். கடவுச்சொற்கள் உலாவியின் local storage அல்லது session storage-இல் சேமிக்கப்படுவதில்லை.']
    },
    {
      title: 'வெளிப்புற சேவைகள்',
      paragraphs: ['எழுத்துருக்கள், வரைபடம் மற்றும் சில விளக்கப் படங்களுக்கு Google Fonts, Google Maps மற்றும் Unsplash போன்ற வெளிப்புற சேவைகள் பயன்படுத்தப்படலாம். அவற்றின் உள்ளடக்கத்தை ஏற்றும்போது உங்கள் உலாவி அந்தச் சேவைகளுடன் நேரடியாக இணைகிறது; அவற்றின் தனியுரிமை நடைமுறைகள் தனித்தனியாக இருக்கும்.']
    },
    {
      title: 'தகவல் திருத்தம் அல்லது நீக்கம்',
      paragraphs: ['உங்கள் விண்ணப்பத் தகவலை அணுகுதல், திருத்துதல் அல்லது நீக்குதல் குறித்து கேட்க anbinum.charity@gmail.com என்ற முகவரியில் அறக்கட்டளையைத் தொடர்புகொள்ளுங்கள். கோரிக்கைகள் சரிபார்க்கப்பட்டு, பொருந்தக்கூடிய பதிவேடு தேவைகளைக் கருத்தில் கொண்டு கையாளப்படும். இந்த இணையதளத்தில் தரவை வைத்திருப்பதற்கான நிலையான காலவரம்பு தற்போது வெளியிடப்படவில்லை.']
    }
  ] : [
    {
      title: 'Information we collect',
      paragraphs: ['The information collected depends on which form you submit.'],
      items: [
        'Membership applications: name, email, mobile number, age, occupation and city.',
        'Volunteer registrations: name, contact details, city, occupation, preferred activities, availability and message.',
        'Blood donor registrations: name, contact details, blood group, location, last donation date, availability and contact consent.',
        'Blood requests: patient name, requester contact details, blood group, units required, hospital, location and required date.'
      ]
    },
    {
      title: 'How we use information',
      paragraphs: ['We use submitted details to review applications and blood requests, contact applicants, and calculate district-level donor availability counts. Admin push notifications use generic messages and do not include applicants’ personal details.']
    },
    {
      title: 'Access and sharing',
      paragraphs: ['Submitted applications are handled by authorized trust administrators and technical service providers only as needed to operate the website and respond to requests. We use personal information only for the trust’s charitable and community-support purposes and the uses described here. We do not sell, rent, use it for advertising or commercial gain, or share it with unrelated organizations. Necessary service providers may process information only to operate the site or deliver a function you request. Public blood searches show aggregate counts only; donor names, phone numbers and email addresses are not shown publicly.']
    },
    {
      title: 'WhatsApp contact form',
      paragraphs: ['The Contact form opens a prefilled WhatsApp message. Review it and press Send in WhatsApp yourself. Once sent, WhatsApp handles the message under its own privacy policy.']
    },
    {
      title: 'Admin sessions and notifications',
      paragraphs: ['The admin area uses a secure HTTP-only session cookie. If an admin allows browser notifications, that device’s push subscription is stored with the admin account. Passwords are not stored in browser local or session storage.']
    },
    {
      title: 'External services',
      paragraphs: ['The site may load Google Fonts, an embedded Google Map and illustrative images from services such as Unsplash. Your browser connects directly to those providers to load their content; their privacy practices apply separately.']
    },
    {
      title: 'Data requests and retention',
      paragraphs: ['To ask about accessing, correcting or deleting an application, contact the trust at anbinum.charity@gmail.com. Requests will be reviewed with applicable record-keeping needs in mind. The website does not currently publish a fixed retention period for submitted records.']
    }
  ]

  return <>
    <section className="page-hero"><div className="container"><div className="page-hero-copy"><div className="eyebrow"><span/>{ta ? 'உங்கள் தனியுரிமை' : 'YOUR PRIVACY'}</div><h1>{ta ? 'தனியுரிமைக் கொள்கை' : 'Privacy policy'}</h1><p>{ta ? 'இந்த இணையதளம் நீங்கள் சமர்ப்பிக்கும் தகவல்களை எவ்வாறு கையாளுகிறது என்பதை அறியுங்கள்.' : 'A plain-language overview of the information this website handles and how it is used.'}</p></div></div><span className="page-hero-orb"/></section>
    <section className="section"><div className="container privacy-copy privacy-policy">
      {sections.map(section => <article className="privacy-policy-section" key={section.title}><h2>{section.title}</h2>{section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}{section.items && <ul>{section.items.map(item => <li key={item}>{item}</li>)}</ul>}</article>)}
      <article className="privacy-policy-contact"><h2>{ta ? 'தொடர்புக்கு' : 'Contact us'}</h2><p>{ta ? 'தனியுரிமை தொடர்பான கேள்விகளுக்கு அறக்கட்டளையை மின்னஞ்சல் மூலம் தொடர்புகொள்ளுங்கள்.' : 'For privacy questions or requests, email Anbinum Charitable Trust.'}</p><a href="mailto:anbinum.charity@gmail.com">anbinum.charity@gmail.com</a></article>
    </div></section>
  </>
}
