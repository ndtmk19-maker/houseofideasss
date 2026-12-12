import { lazy, Suspense } from 'react'
import { IS_MOBILE } from '../lib/device'

const AboutDesktop = lazy(() => import('./About.desktop'))
const AboutMobile = lazy(() => import('./About.mobile'))

if (typeof window !== 'undefined' && !IS_MOBILE) {
  void import('./About.desktop')
}

export function About() {
  const Comp = IS_MOBILE ? AboutMobile : AboutDesktop
  return (
    <Suspense fallback={<section id="about" data-act="about" aria-hidden="true" className="relative pt-[14vh]" style={{ minHeight: '2050px' }} />}>
      <Comp />
    </Suspense>
  )
}
