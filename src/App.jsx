import { useEffect } from 'react'
import { MotionConfig, motion, useScroll, useSpring } from 'framer-motion'
import { PROFILE } from './data/content'
import { markReady } from './lib/boot'
import { destroyLenis, initLenis } from './lib/scroll'
import Boundary, { Fallback } from './components/Boundary.jsx'
import Preloader from './components/Preloader.jsx'
import Cursor from './components/Cursor.jsx'
import Nav from './components/Nav.jsx'
import Hero from './components/Hero.jsx'
import About from './components/About.jsx'
import Work from './components/Work.jsx'
import Signal from './components/Signal.jsx'
import Journey from './components/Journey.jsx'
import Toolbelt from './components/Toolbelt.jsx'
import Lab from './components/Lab.jsx'
import Contact from './components/Contact.jsx'
import Footer from './components/Footer.jsx'
import Toaster from './components/Toaster.jsx'

function ScrollMeter() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 40, mass: 0.3 })
  return <motion.div className="scroll-meter" style={{ scaleX }} aria-hidden="true" />
}

// If these crash, undo what would leave the page covered, locked or without a pointer.
const dropCurtain = () => {
  document.documentElement.classList.remove('is-booting')
  markReady()
}
const showPointer = () => document.documentElement.classList.remove('has-cursor')

export default function App() {
  useEffect(() => {
    initLenis()
    return () => destroyLenis()
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Boundary onError={dropCurtain}>
        <Preloader />
      </Boundary>
      <Boundary onError={showPointer}>
        <Cursor />
      </Boundary>
      <Boundary>
        <Nav />
      </Boundary>
      <Boundary>
        <ScrollMeter />
      </Boundary>
      <main id="main">
        <Boundary fallback={<Fallback id="top" title={PROFILE.name} heading="h1" />}>
          <Hero />
        </Boundary>
        <Boundary fallback={<Fallback id="about" title="About" />}>
          <About />
        </Boundary>
        <Boundary fallback={<Fallback id="work" title="Selected work" />}>
          <Work />
        </Boundary>
        <Boundary fallback={<Fallback id="signal" title="Signal" />}>
          <Signal />
        </Boundary>
        <Boundary fallback={<Fallback id="journey" title="Journey" />}>
          <Journey />
        </Boundary>
        <Boundary fallback={<Fallback id="toolbelt" title="Toolbelt" />}>
          <Toolbelt />
        </Boundary>
        <Boundary fallback={<Fallback id="lab" title="Lab" />}>
          <Lab />
        </Boundary>
        <Boundary fallback={<Fallback id="contact" title="Contact" />}>
          <Contact />
        </Boundary>
      </main>
      <Boundary fallback={<Fallback as="footer" title={PROFILE.name} />}>
        <Footer />
      </Boundary>
      <Boundary>
        <Toaster />
      </Boundary>
      <div className="grain" aria-hidden="true" />
    </MotionConfig>
  )
}
