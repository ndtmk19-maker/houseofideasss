import { cn } from '../lib/cn'

/** The official House of Ideas mark (from the original site's NewHiIcon SVG, unchanged). */
export function LogoMark({ className }: { className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}brand/hoi-logo.svg`} width={141} height={195} alt="" aria-hidden="true" className={cn('block', className)} draggable={false} />
}
