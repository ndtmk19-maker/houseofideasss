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

/** The journey: logo → who we are → departments → the latest event → every event → workshops → trainings → people → reviews → the logo again. */
export default function Home({ still }: { still: boolean }) {
  return (
    <>
      <Hero still={still} />
      <About />
      <Numbers />
      <Departments still={still} />
      <Spotlight still={still} />
      <EventsFolder />
      <WorkshopsHall />
      <Formations />
      <Partners />
      <Reviews />
      <Close still={still} />
    </>
  )
}
