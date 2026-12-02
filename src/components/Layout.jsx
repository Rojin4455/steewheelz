import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import BrandIntro from './BrandIntro'
import FloatingWhatsApp from './FloatingWhatsApp'
import { isChristmasEdition } from '../config/season'
import '../styles/christmas.css'

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <div className={isChristmasEdition ? 'christmas' : undefined}>
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
      <FloatingWhatsApp />
      <BrandIntro />
    </div>
  )
}
