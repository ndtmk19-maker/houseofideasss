import { useEffect, useState } from 'react'
import { IS_MOBILE } from '../lib/device'
import { refresh } from '../scroll/runtime'
import { About } from '../sections/About'
import { Close } from '../sections/Close'
import { Departments } from '../sections/Departments'
import { EventsFolder } from '../sections/EventsFolder'
import { Formations } from '../sections/Formations'
import { Hero } from '../sections/Hero'
import { Numbers } from '../sections/Numbers'
import { Partners } from '../sections/Partners'
import { Reviews } from '../sections/Reviews'
import { Spotlight } from '../sections/Spotlight'
import { WorkshopsHall } from '../sections/WorkshopsHall'

const FINAL_STAGE = 9

/**
 * The journey: logo → who we are → departments → the latest event → every event → workshops → trainings → people → reviews → the logo again.
 * Desktop mounts all 11 acts immediately (unchanged). Mobile mounts Hero on frame 0 and yields one section per
 * slice across idle frames during the intro animation so no single mount exceeds the 50ms long-task budget,
 * flushing immediately on scroll, touch, or hash navigation.
 */
export default function Home({ still }: { still: boolean }) {
  const [stage, setStage] = useState(() => {
    if (!IS_MOBILE) return FINAL_STAGE
    if (typeof window !== 'undefined' && (window.location.hash || window.scrollY > 10)) return FINAL_STAGE
    return 0
  })

  useEffect(() => {
    if (!IS_MOBILE || stage >= FINAL_STAGE) return
    let dead = false
    const flush = () => {
      if (!dead) setStage(FINAL_STAGE)
    }
    addEventListener('touchstart', flush, { passive: true, once: true })
    addEventListener('wheel', flush, { passive: true, once: true })
    addEventListener('scroll', flush, { passive: true, once: true })
    const t = setTimeout(() => {
      if (!dead) setStage((s) => (s < FINAL_STAGE ? s + 1 : s))
    }, stage === 0 ? 60 : 50)
    return () => {
      dead = true
      clearTimeout(t)
      removeEventListener('touchstart', flush)
      removeEventListener('wheel', flush)
      removeEventListener('scroll', flush)
    }
  }, [stage])

  useEffect(() => {
    if (IS_MOBILE && stage === FINAL_STAGE) refresh()
  }, [stage])

  return (
    <>
      <Hero still={still} />
      {stage >= 1 && <About />}
      {stage >= 2 && <Numbers />}
      {stage >= 3 && <Departments still={still} />}
      {stage >= 4 && <Spotlight still={still} />}
      {stage >= 5 && <EventsFolder />}
      {stage >= 6 && <WorkshopsHall />}
      {stage >= 7 && <Formations />}
      {stage >= 8 && <Partners />}
      {stage >= 9 && (
        <>
          <Reviews />
          <Close still={still} />
        </>
      )}
      {stage < FINAL_STAGE && <div data-hydrating aria-hidden="true" style={{ minHeight: '9000px' }} />}
    </>
  )
}
