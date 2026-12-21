import { useEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { LanguageProvider, useLanguage } from './context/LanguageContext'
import { MemberProvider } from './context/MemberContext'
import { ActivityProvider } from './context/ActivityContext'
import { VolunteerProvider } from './context/VolunteerContext'
import { Footer, MemberModal, Navbar } from './components/layout'
import { AdminRoutes } from './admin/AdminRoutes'
import { AboutPage, ActivitiesPage, ContactPage, DonatePage, GalleryPage, HomePage, MissionPage, NotFoundPage, PrivacyPage, VolunteerPage } from './pages'
import { BloodConnectPage, BloodDonorRegistrationPage, BloodRequestPage } from './BloodConnectPage'
import { MemberVerificationPage } from './MemberVerificationPage'

function AppContent() {
  const [joinOpen, setJoinOpen] = useState(false)
  const location = useLocation(); const { language } = useLanguage()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); const pageName = location.pathname === '/' ? 'Home' : location.pathname.startsWith('/m/') ? 'Membership Verification' : location.pathname.startsWith('/blood-connect') ? 'Blood Support' : location.pathname.slice(1).replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()); document.title = `${pageName} | Anbinum Charitable Trust`; const meta = document.querySelector('meta[name="description"]'); meta?.setAttribute('content', 'Serving with love, compassion and hope — Anbinum Charitable Trust, Tamil Nadu.'); document.documentElement.lang = language }, [location.pathname, language])
  const pageProps = { onJoin: () => setJoinOpen(true) }
  const isAdmin = location.pathname === '/admin' || location.pathname.startsWith('/admin/')
  return <>
    {!isAdmin && <Navbar onJoin={pageProps.onJoin}/>}
    {isAdmin ? <Routes><Route path="/admin/*" element={<AdminRoutes/>}/></Routes> : <main><Routes>
      <Route path="/" element={<HomePage {...pageProps}/>}/>
      <Route path="/about" element={<AboutPage {...pageProps}/>}/>
      <Route path="/mission" element={<MissionPage {...pageProps}/>}/>
      <Route path="/activities" element={<ActivitiesPage/>}/>
      <Route path="/activities/:activityId" element={<ActivitiesPage/>}/>
      <Route path="/gallery" element={<GalleryPage/>}/>
      <Route path="/volunteer" element={<VolunteerPage/>}/>
      <Route path="/donate" element={<DonatePage/>}/>
      <Route path="/contact" element={<ContactPage/>}/>
      <Route path="/blood-connect" element={<BloodConnectPage/>}/>
      <Route path="/blood-connect/register" element={<BloodDonorRegistrationPage/>}/>
      <Route path="/blood-connect/request" element={<BloodRequestPage/>}/>
      <Route path="/m/:slug" element={<MemberVerificationPage/>}/>
      <Route path="/privacy" element={<PrivacyPage/>}/>
      <Route path="*" element={<NotFoundPage/>}/>
    </Routes></main>}
    {!isAdmin && <><Footer onJoin={pageProps.onJoin}/><MemberModal open={joinOpen} onClose={() => setJoinOpen(false)}/></>}
  </>
}
export default function App() { return <LanguageProvider><MemberProvider><ActivityProvider><VolunteerProvider><AppContent/></VolunteerProvider></ActivityProvider></MemberProvider></LanguageProvider> }
