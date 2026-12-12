import { lazy, Suspense } from 'react'
import { IS_MOBILE } from '../lib/device'

const NumbersDesktop = lazy(() => import('./Numbers.desktop'))
const NumbersMobile = lazy(() => import('./Numbers.mobile'))

if (typeof window !== 'undefined' && !IS_MOBILE) {
  void import('./Numbers.desktop')
}

export function Numbers() {
  const Comp = IS_MOBILE ? NumbersMobile : NumbersDesktop
  return (
    <Suspense fallback={<section data-act="numbers" aria-hidden="true" className="relative py-[12vh]" style={{ minHeight: '420px' }} />}>
      <Comp />
    </Suspense>
  )
}
