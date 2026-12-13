import * as React from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react'
import { Link } from 'react-router'
import { isReduced, REDUCE } from '../lib/motion'

/**
 * Disc Cascade: the club's events as printed discs on a slanted line that climbs out of the page toward you. The disc
 * in the middle is the chosen event, the ones before it shrink away down to the left, the next one looms large at the
 * top right. Moving through them the line slides, every disc rolls like a wheel and swings into its new pose a moment
 * behind, and the event's credits (date, venue, hours, visitors, guests) and its summary change over with it.
 *
 * Adapted from the Disc Cascade Carousel (Tilt Cascade engine): one number, the position, chased by two springs, a
 * stiff one for the slide and a looser one for depth, turn and roll. Drag, flick, sideways swipes, arrow keys, the
 * index menu and the buttons all move the target. Frames go straight to the DOM and stop once the springs settle.
 * Restyled for House of Ideas: transparent over the world, bone ink, gold accents, the site's display and mono faces,
 * each event's poster printed as the disc's label.
 */

export type DiscCredit = { label: string; value: string | string[] }
export type DiscItem = {
  id: number | string
  title: string
  /** The label art: the event poster, square. */
  src: string
  alt?: string
  credits: DiscCredit[]
  /** Short summary under the stage. */
  summary?: string
  /** Where the chosen disc and its button lead. */
  href: string
  /** Fine print round the rim. */
  fine?: string
  /** "arc" follows the top of the disc, "block" stacks the title above the hub. */
  labelStyle?: 'arc' | 'block'
}

// #region motion
const indexAt = (pos: number, n: number) => (n <= 0 ? 0 : Math.min(Math.max(Math.round(pos), 0), n - 1))
const rubber = (pos: number, n: number) => (pos < 0 ? pos / 3 : pos > n - 1 ? n - 1 + (pos - (n - 1)) / 3 : pos)
function springOf(bounce: number, duration: number) {
  const b = Math.min(Math.max(bounce, 0), 0.9)
  return { omega: (2 * Math.PI) / Math.max(duration, 0.1), slide: 1 - b / 2, tilt: 1 - b }
}
/** One semi-implicit Euler step, sub-stepped so a long frame can't blow it up. */
function springStep(x: number, v: number, target: number, omega: number, zeta: number, dt: number) {
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)))
  const h = dt / steps
  for (let k = 0; k < steps; k++) {
    v += (-omega * omega * (x - target) - 2 * zeta * omega * v) * h
    x += v * h
  }
  return [x, v]
}
/** Where a released drag comes to rest: about a fifth of a second of the flick, at most three discs on. */
function releaseTarget(pos: number, velocity: number, n: number) {
  const here = Math.round(pos)
  const t = Math.min(Math.max(Math.round(pos + velocity * 0.2), here - 3), here + 3)
  return Math.min(Math.max(t, 0), n - 1)
}
type PoseConfig = { spacing: number; rise: number; depth: number; yaw: number; fan: number; roll: number }
/** A disc's pose: position follows the sliding line (dx), depth, turn and roll the trailing spring (d). */
function poseOf(dx: number, d: number, c: PoseConfig) {
  const near = Math.min(d, 2.2)
  return {
    x: dx * c.spacing,
    y: -dx * c.rise,
    z: near * c.depth,
    yaw: c.yaw + d * c.fan,
    roll: d * c.roll,
    zIndex: 100 + Math.round(d * 10),
    opacity: d < -2.5 ? Math.max(0, 1 - (-d - 2.5) / 1.2) : 1,
    hidden: dx < -4 || dx > 2.8,
  }
}
// #endregion

// #region label print
const wrapLabel = (text: string, max: number) => {
  const out: string[] = []
  let cur = ''
  for (const w of text.trim().split(/\s+/)) {
    if (!w) continue
    if (cur && (cur + ' ' + w).length > max) {
      out.push(cur)
      cur = w
    } else cur = cur ? cur + ' ' + w : w
  }
  if (cur) out.push(cur)
  return out
}
const fitSize = (chars: number, room: number, max: number) => Math.max(6, Math.min(max, room / (Math.max(chars, 1) * 0.6)))
const textWidth = (chars: number, fs: number) => Math.max(chars, 1) * fs * 0.6
const pad = (n: number) => (n < 10 ? '0' + n : '' + n)
const lines = (v: string | string[]) => (Array.isArray(v) ? v : [v])

/** The title round the top (or stacked above the hub), fine print round the rim, the club's name under the hub. */
function Print({ item, uid }: { item: DiscItem; uid: string }) {
  const label = item.title.toUpperCase()
  const fine = (item.fine ?? '').toUpperCase()
  // a dark halo under the print keeps it legible over any poster, like a knocked-out plate
  const halo = { stroke: 'rgba(11,8,18,.62)', strokeLinejoin: 'round' as const, paintOrder: 'stroke' as const }
  let headline: React.ReactNode = null
  if ((item.labelStyle ?? 'arc') === 'arc') {
    const fs = fitSize(label.length, 226 * 0.86, 19)
    headline = (
      <text fill="#fff" fontSize={fs.toFixed(2)} fontWeight="800" textAnchor="middle" textLength={Math.min(textWidth(label.length, fs), 200).toFixed(1)} lengthAdjust="spacingAndGlyphs" strokeWidth="2.6" {...halo}>
        <textPath href={'#' + uid + 'top'} startOffset="50%">
          {label}
        </textPath>
      </text>
    )
  } else {
    const ls = wrapLabel(label, 12).slice(0, 3)
    const fs = Math.min(fitSize(Math.max(...ls.map((l) => l.length)), 112, 18), 32 / (ls.length * 0.98))
    const lh = fs * 1.02
    const y0 = 58 - (ls.length - 1) * lh
    headline = (
      <g fill="#fff" fontSize={fs.toFixed(2)} fontWeight="800" strokeWidth="2.6" {...halo}>
        {ls.map((l, k) => {
          const y = y0 + k * lh
          const room = 2 * Math.sqrt(Math.max(0, 86 * 86 - (100 - y + fs * 0.35) ** 2))
          return (
            <text key={k} x="100" y={y.toFixed(2)} textAnchor="middle" textLength={Math.min(textWidth(l.length, fs), room).toFixed(1)} lengthAdjust="spacingAndGlyphs">
              {l}
            </text>
          )
        })}
      </g>
    )
  }
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <path id={uid + 'top'} d="M28 100a72 72 0 1 1 144 0" />
        <path id={uid + 'bot'} d="M14 100a86 86 0 0 0 172 0" />
      </defs>
      {headline}
      {fine ? (
        <text fill="#fff" fontSize="5.4" letterSpacing=".8" textAnchor="middle" opacity=".92" strokeWidth="1.3" {...halo} style={{ fontFamily: 'var(--font-mono)' }}>
          <textPath href={'#' + uid + 'bot'} startOffset="50%">
            {fine.length > 110 ? fine.slice(0, 108) + '…' : fine}
          </textPath>
        </text>
      ) : null}
      <text x="100" y="152" fill="#ffd524" fontSize="7.4" fontWeight="800" letterSpacing=".6" textAnchor="middle" strokeWidth="1.4" {...halo}>
        HOUSE OF IDEAS
      </text>
    </svg>
  )
}

/** The clear clamping ring, the stacking ridge and the mirror band round the hole, the inner ring in the club's gold. */
function Hub({ uid }: { uid: string }) {
  return (
    <svg className="dc-hub" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id={uid + 'metal'} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset=".45" stopColor="#c99a0e" />
          <stop offset=".55" stopColor="#ffe27a" />
          <stop offset="1" stopColor="#9c7408" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="35.5" fill="none" stroke={'url(#' + uid + 'metal)'} strokeWidth="4" />
      <circle cx="100" cy="100" r="25.5" fill="rgba(226,220,238,.8)" stroke="rgba(226,220,238,.8)" strokeWidth="16" />
      <circle cx="100" cy="100" r="17.6" fill="none" stroke="rgba(255,255,255,.95)" strokeWidth="1.4" />
      <circle cx="100" cy="100" r="22" fill="none" stroke="rgba(0,0,0,.14)" strokeWidth=".6" />
      <circle cx="100" cy="100" r="27" fill="none" stroke="rgba(255,255,255,.75)" strokeWidth="1.6" />
      <circle cx="100" cy="100" r="28.6" fill="none" stroke="rgba(0,0,0,.12)" strokeWidth=".6" />
      <circle cx="100" cy="100" r="33.3" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth=".7" />
      <circle cx="100" cy="100" r="99.3" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.2" />
    </svg>
  )
}
// #endregion

const CSS = `
.dc-root{position:relative;overflow:hidden;width:100%;container-type:inline-size;color:var(--color-bone);user-select:none;-webkit-user-select:none;touch-action:pan-y;outline:none;-webkit-tap-highlight-color:transparent;--dc-pad:clamp(16px,3.4cqw,44px);font-family:var(--font-sans)}
.dc-root:focus-visible{box-shadow:inset 0 0 0 2px var(--color-gold)}
.dc-root[data-dragging],.dc-root[data-dragging] .dc-slide{cursor:grabbing}
.dc-glow{position:absolute;left:57%;top:54%;width:calc(var(--dc-s)*2.4);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,rgb(127 17 224/.32),rgb(127 17 224/.08) 60%,transparent)}
.dc-stage{position:absolute;left:57%;top:54%;width:var(--dc-s);aspect-ratio:1/1;transform:translate(-50%,-50%);perspective:calc(var(--dc-s)*3.2)}
.dc-slide{position:absolute;inset:0;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;border-radius:50%;cursor:pointer;will-change:transform;transform-style:preserve-3d;-webkit-tap-highlight-color:transparent;outline:none}
.dc-tilt{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .5s var(--ease-out-quart)}
.dc-slide[data-active] .dc-tilt{transform:translateZ(var(--dc-lift,0px)) rotateX(calc(var(--dc-py,0)*-12deg)) rotateY(calc(var(--dc-px,0)*12deg))}
.dc-slide[data-active]:hover{--dc-lift:calc(var(--dc-s)*.05)}
.dc-shade{position:absolute;inset:0;border-radius:50%;pointer-events:none;transform:translate3d(0,8%,-18px) scale(.97);background:radial-gradient(circle closest-side,transparent 30%,rgba(0,0,0,.45) 52%,rgba(0,0,0,.2) 80%,transparent 100%)}
.dc-edge,.dc-disc{position:absolute;inset:0;border-radius:50%;-webkit-mask:radial-gradient(circle closest-side,transparent 16.6%,#000 17.1%);mask:radial-gradient(circle closest-side,transparent 16.6%,#000 17.1%)}
.dc-edge{transform:translateZ(-4px);background:linear-gradient(160deg,#e2dcef,#7d6a9c 55%,#cbbfe0)}
.dc-disc{overflow:hidden;background:var(--color-night-high);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3),inset 0 0 0 2px rgba(0,0,0,.1)}
.dc-roll,.dc-idle{position:absolute;inset:0;border-radius:50%}
.dc-roll{transform:rotate(var(--dc-roll,0deg))}
.dc-root[data-spin] .dc-idle{animation:dc-spin var(--dc-spin) linear infinite;animation-play-state:paused}
.dc-root[data-spin] .dc-slide[data-active] .dc-idle{animation-play-state:running}
.dc-root[data-dragging] .dc-slide .dc-idle{animation-play-state:paused}
@keyframes dc-spin{to{transform:rotate(1turn)}}
.dc-idle>img{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block;object-fit:cover;filter:saturate(1.05) brightness(.82)}
.dc-idle>svg,.dc-hub{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block;overflow:visible;font-family:var(--font-display)}
.dc-hub{pointer-events:none}
.dc-sheen{position:absolute;inset:0;border-radius:50%;pointer-events:none;mix-blend-mode:screen;opacity:.6;background:conic-gradient(from calc(var(--dc-glint,0deg) + var(--dc-px,0)*70deg),transparent 0deg,rgba(255,255,255,.5) 16deg,transparent 38deg,transparent 140deg,rgba(181,140,255,.36) 168deg,rgba(255,170,225,.3) 186deg,rgba(255,213,36,.3) 200deg,transparent 224deg,transparent 360deg),radial-gradient(circle at 32% 24%,rgba(255,255,255,.28),transparent 46%)}
.dc-slide:focus-visible .dc-disc{box-shadow:inset 0 0 0 3px var(--color-night),inset 0 0 0 6px var(--color-gold)}
.dc-menu{position:absolute;bottom:var(--dc-pad);left:var(--dc-pad);z-index:6}
.dc-menubtn{display:inline-flex;align-items:center;gap:6px;margin:0;padding:8px 12px;border:1px solid var(--line-strong);background:rgb(11 8 18/.5);color:inherit;font:500 11px/1 var(--font-mono);letter-spacing:.14em;text-transform:uppercase;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:border-color .2s,color .2s}
.dc-menubtn:hover,.dc-menubtn[aria-expanded=true]{border-color:var(--color-gold);color:var(--color-gold)}
.dc-menubtn svg{transition:transform .25s}.dc-menubtn[aria-expanded=true] svg{transform:rotate(180deg)}
.dc-list{position:absolute;bottom:calc(100% + 8px);left:0;min-width:min(320px,80cqw);max-height:min(60vh,420px);overflow:auto;margin:0;padding:6px;list-style:none;background:rgb(20 15 30/.94);border:1px solid var(--line-strong);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 18px 40px -16px rgba(0,0,0,.7);animation:dc-drop .22s var(--ease-out-quart) both}
@keyframes dc-drop{from{opacity:0;transform:translateY(6px)}}
.dc-opt{display:flex;align-items:baseline;gap:12px;width:100%;margin:0;padding:9px 10px;border:0;background:none;color:inherit;font:inherit;font-size:13px;text-align:left;cursor:pointer}
.dc-opt:hover,.dc-opt:focus-visible{outline:none;background:rgb(236 231 243/.07)}
.dc-opt[aria-current] .dc-optt{color:var(--color-gold)}
.dc-optn{font:500 10px/1 var(--font-mono);color:var(--color-mute)}
.dc-optt{font-family:var(--font-display);font-weight:600}
.dc-opty{margin-left:auto;font:500 10px/1 var(--font-mono);color:var(--color-mute)}
.dc-head{position:absolute;top:calc(var(--dc-pad)*.4);left:var(--dc-pad);z-index:6;width:clamp(200px,24cqw,320px);pointer-events:none}
.dc-kicker{font:500 11px/1 var(--font-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--color-gold);margin-bottom:12px}
.dc-title{margin:0 0 14px;font-family:var(--font-display);font-weight:700;font-size:clamp(22px,2.6cqw,36px);line-height:1;letter-spacing:-.025em;color:#fff;text-wrap:balance}
.dc-dl{margin:0}
.dc-row{display:flex;justify-content:space-between;gap:14px;padding:7px 0 8px;border-top:1px solid var(--line-strong)}
.dc-row dt{font:500 9.5px/14px var(--font-mono);letter-spacing:.14em;text-transform:uppercase;color:var(--color-mute)}
.dc-row dd{margin:0;font-size:12.5px;line-height:16px;text-align:right;color:var(--color-bone)}
.dc-row dd span{display:block}
.dc-in{animation:dc-in .8s var(--ease-out-expo) both;animation-delay:calc(var(--i,0)*60ms)}
@keyframes dc-in{from{opacity:0;transform:translateY(12px);filter:blur(5px)}}
.dc-foot{position:absolute;bottom:calc(var(--dc-pad)*1.05);left:57%;transform:translateX(-50%);z-index:5;width:min(460px,46cqw);text-align:center;display:grid;justify-items:center;gap:14px}
.dc-sum{margin:0;font-size:13.5px;line-height:1.5;color:var(--color-mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;pointer-events:none}
.dc-cta{display:inline-flex;align-items:center;gap:8px;padding:11px 18px;background:var(--color-gold);color:var(--color-ink);font:600 13px/1 var(--font-display);letter-spacing:.02em;text-transform:uppercase;text-decoration:none;transition:background .2s,transform .2s}
.dc-cta:hover{background:#fff}
.dc-cta:active{transform:scale(.97)}
.dc-cta:focus-visible{outline:2px solid #fff;outline-offset:3px}
.dc-ctl{position:absolute;right:var(--dc-pad);bottom:var(--dc-pad);z-index:5;display:flex;align-items:center;gap:10px}
.dc-btn{display:grid;place-items:center;width:42px;height:42px;margin:0;padding:0;border-radius:999px;border:1px solid var(--line-strong);background:rgb(11 8 18/.4);color:inherit;cursor:pointer;transition:background .2s,color .2s,border-color .2s,opacity .2s,transform .2s}
.dc-btn:hover:not(:disabled){background:var(--color-gold);border-color:var(--color-gold);color:var(--color-night)}
.dc-btn:active:not(:disabled){transform:scale(.9)}
.dc-btn:disabled{opacity:.28;cursor:default}
.dc-btn:focus-visible,.dc-menubtn:focus-visible{outline:2px solid var(--color-gold);outline-offset:3px}
.dc-count{font:500 12px/1 var(--font-mono);letter-spacing:.12em;min-width:60px;text-align:center;color:var(--color-mute)}
.dc-count b{font-weight:500;color:var(--color-gold)}
@container (max-width:760px){
  .dc-head{width:calc(100cqw - var(--dc-pad)*2)}
  .dc-row:nth-child(n+3){display:none}
  .dc-title{font-size:clamp(20px,6cqw,28px)}
  .dc-glow,.dc-stage{left:50%;top:56%}
  .dc-foot{width:auto;left:var(--dc-pad);right:var(--dc-pad);bottom:calc(var(--dc-pad) + 58px);transform:none;justify-items:start;text-align:left}
  .dc-sum{display:none}
  .dc-ctl{gap:6px}
  .dc-count{min-width:44px}
}
@media (prefers-reduced-motion:reduce){html:not(.w-on) .dc-root .dc-idle{animation:none}html:not(.w-on) .dc-in,html:not(.w-on) .dc-list{animation:none}html:not(.w-on) .dc-tilt,html:not(.w-on) .dc-btn,html:not(.w-on) .dc-menubtn svg{transition:none}}
`

type Props = {
  items: DiscItem[]
  height?: string
  discSize?: string
  defaultIndex?: number
  /** Seconds per idle revolution of the chosen disc. 0 stops it. */
  spin?: number
  kicker?: (item: DiscItem, index: number) => string
  ariaLabel?: string
}

const CFG = { spacing: 1.02, rise: 0.24, depth: 0.42, yaw: 22, fan: -10, tilt: -6, roll: 110, bounce: 0.22, duration: 0.9 }

export default function DiscCascade({
  items,
  height = 'clamp(640px, 92svh, 900px)',
  discSize = 'clamp(190px, min(46vmin, 36vw), 400px)',
  defaultIndex = 0,
  spin = 24,
  kicker,
  ariaLabel = 'Events',
}: Props) {
  const n = items.length
  const start = Math.min(Math.max(defaultIndex, 0), Math.max(n - 1, 0))
  const [active, setActive] = React.useState(start)
  const [dragging, setDragging] = React.useState(false)
  const [menu, setMenu] = React.useState(false)

  const uid = 'dc' + React.useId().replace(/[^a-zA-Z0-9]/g, '')
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const stageRef = React.useRef<HTMLDivElement | null>(null)
  const menuRef = React.useRef<HTMLDivElement | null>(null)
  const slideRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const linkRef = React.useRef<HTMLAnchorElement | null>(null)

  // everything the frame loop reads, kept off React state so a frame costs no render
  const E = React.useRef({
    a: start,
    va: 0,
    b: start,
    vb: 0,
    target: start,
    raf: 0,
    last: 0,
    size: 300,
    reduced: false,
    drag: null as null | { id: number; x0: number; pos0: number; moved: boolean; samples: { t: number; x: number }[] },
    clickBlock: false,
    wheel: 0,
    wheelAt: 0,
    stepAt: 0,
  }).current
  const nRef = React.useRef(n)
  nRef.current = n
  const activeRef = React.useRef(active)
  activeRef.current = active

  const styleFor = (i: number, a: number, b: number) => {
    const p = poseOf(i - a, i - b, CFG)
    return {
      transform: `translate3d(calc(${p.x.toFixed(4)} * var(--dc-s)), calc(${p.y.toFixed(4)} * var(--dc-s)), calc(${p.z.toFixed(4)} * var(--dc-s))) rotateZ(${CFG.tilt}deg) rotateY(${p.yaw.toFixed(3)}deg) rotateX(8deg)`,
      roll: p.roll.toFixed(2) + 'deg',
      glint: (p.yaw * 3 + p.x * 40).toFixed(1) + 'deg',
      zIndex: p.zIndex,
      opacity: p.opacity,
      hidden: p.hidden || p.opacity <= 0,
    }
  }

  const paint = () => {
    for (let i = 0; i < slideRefs.current.length; i++) {
      const el = slideRefs.current[i]
      if (!el) continue
      const t = styleFor(i, E.a, E.b)
      el.style.transform = t.transform
      el.style.zIndex = '' + t.zIndex
      el.style.opacity = t.opacity < 1 ? t.opacity.toFixed(3) : ''
      el.style.visibility = t.hidden ? 'hidden' : ''
      el.style.setProperty('--dc-roll', t.roll)
      el.style.setProperty('--dc-glint', t.glint)
    }
  }

  const frame = (now: number) => {
    const dt = Math.min((now - (E.last || now)) / 1000, 1 / 20)
    E.last = now
    const s = springOf(CFG.bounce, CFG.duration)
    if (E.reduced && !E.drag) {
      E.a = E.b = E.target
      E.va = E.vb = 0
    } else {
      // while dragging the line is under the finger and only the swing chases it
      if (!E.drag) [E.a, E.va] = springStep(E.a, E.va, E.target, s.omega, s.slide, dt)
      ;[E.b, E.vb] = springStep(E.b, E.vb, E.a, s.omega * 1.05, s.tilt, dt)
    }
    paint()
    const settled = !E.drag && Math.abs(E.a - E.target) < 1e-3 && Math.abs(E.va) < 1e-2 && Math.abs(E.b - E.a) < 1e-3 && Math.abs(E.vb) < 1e-2
    if (settled) {
      E.a = E.b = E.target
      E.va = E.vb = 0
      paint()
      E.raf = 0
      E.last = 0
      return
    }
    E.raf = requestAnimationFrame(frame)
  }
  const kick = () => {
    if (!E.raf) E.raf = requestAnimationFrame(frame)
  }
  const setTarget = (t: number) => {
    const count = nRef.current
    if (!count) return
    E.target = Math.min(Math.max(t, 0), count - 1)
    const i = indexAt(E.target, count)
    if (i !== activeRef.current) setActive(i)
    kick()
  }
  const goTo = (i: number) => setTarget(i)
  const step = (by: number) => setTarget(Math.round(E.target) + by)

  // a shorter list mustn't leave the position past its end
  React.useEffect(() => {
    if (n && E.target > n - 1) setTarget(n - 1)
    paint()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n])

  React.useEffect(() => {
    const mq = matchMedia(REDUCE)
    const on = () => (E.reduced = isReduced())
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [E])

  // the disc size in px, for turning drag distance into discs
  React.useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const measure = () => (E.size = el.offsetWidth || 300)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [E])

  React.useEffect(() => () => cancelAnimationFrame(E.raf), [E])

  // sideways trackpad swipes step through; the vertical wheel is left to the page
  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      const now = performance.now()
      if (now - E.wheelAt > 160) E.wheel = 0
      E.wheelAt = now
      E.wheel += e.deltaX
      if (Math.abs(E.wheel) > 50 && now - E.stepAt > 320) {
        step(Math.sign(E.wheel))
        E.wheel = 0
        E.stepAt = now
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [E])

  // the index menu closes on an outside press or Escape
  React.useEffect(() => {
    if (!menu) return
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [menu])

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || !n) return
    if ((e.target as Element).closest('[data-dc-ui]')) return
    E.drag = { id: e.pointerId, x0: e.clientX, pos0: E.a, moved: false, samples: [{ t: e.timeStamp, x: e.clientX }] }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    // the glint and the chosen disc's lean follow a mouse, never a finger
    if (e.pointerType === 'mouse' && !E.drag?.moved) {
      const st = stageRef.current?.getBoundingClientRect()
      const root = rootRef.current
      if (st && root) {
        const cx = Math.max(-1, Math.min(1, (e.clientX - (st.left + st.width / 2)) / st.width))
        const cy = Math.max(-1, Math.min(1, (e.clientY - (st.top + st.height / 2)) / st.height))
        root.style.setProperty('--dc-px', cx.toFixed(3))
        root.style.setProperty('--dc-py', cy.toFixed(3))
      }
    }
    const d = E.drag
    if (!d || d.id !== e.pointerId) return
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x0) < 6) return
      d.moved = true
      d.x0 = e.clientX
      d.pos0 = E.a
      E.va = 0
      rootRef.current?.setPointerCapture(e.pointerId)
      setDragging(true)
    }
    E.a = rubber(d.pos0 - (e.clientX - d.x0) / (E.size * CFG.spacing), nRef.current)
    d.samples.push({ t: e.timeStamp, x: e.clientX })
    if (d.samples.length > 6) d.samples.shift()
    const i = indexAt(E.a, nRef.current)
    if (i !== activeRef.current) setActive(i)
    kick()
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const d = E.drag
    if (!d || d.id !== e.pointerId) return
    E.drag = null
    if (!d.moved) return
    setDragging(false)
    E.clickBlock = true
    setTimeout(() => (E.clickBlock = false), 0)
    const first = d.samples[0]
    const last = d.samples[d.samples.length - 1]
    const ms = Math.max(last.t - first.t, 1)
    // px per ms into discs per second, against the drag direction
    const v = e.type === 'pointercancel' ? 0 : (-(last.x - first.x) / ms / (E.size * CFG.spacing)) * 1000
    E.va = v
    setTarget(releaseTarget(E.a, v, nRef.current))
  }
  const onPointerLeave = () => {
    rootRef.current?.style.setProperty('--dc-px', '0')
    rootRef.current?.style.setProperty('--dc-py', '0')
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && menu) return setMenu(false)
    if ((e.target as Element).closest('[data-dc-menu]')) return
    let handled = true
    if (e.key === 'ArrowRight') step(1)
    else if (e.key === 'ArrowLeft') step(-1)
    else if (e.key === 'Home') goTo(0)
    else if (e.key === 'End') goTo(n - 1)
    else handled = false
    if (handled) e.preventDefault()
  }
  const onSlideClick = (i: number) => {
    if (E.clickBlock) return
    // the chosen disc opens its event; any other comes to the middle
    if (i === active) linkRef.current?.click()
    else goTo(i)
  }

  const current = items[active]
  return (
    <div
      ref={rootRef}
      className="dc-root"
      style={{ height, ['--dc-s' as string]: discSize, ['--dc-spin' as string]: spin + 's' } as React.CSSProperties}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      data-dragging={dragging ? '' : undefined}
      data-spin={spin > 0 ? '' : undefined}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerLeave}
    >
      <style>{CSS}</style>
      <div className="dc-glow" aria-hidden="true" />

      {n > 1 ? (
        <div className="dc-menu" ref={menuRef} data-dc-menu="" data-dc-ui="">
          <button type="button" className="dc-menubtn" aria-haspopup="true" aria-expanded={menu} aria-controls={uid + 'list'} onClick={() => setMenu((m) => !m)}>
            All events <ChevronDown size={12} strokeWidth={2} className="rotate-180" />
          </button>
          {menu ? (
            <ul className="dc-list" id={uid + 'list'} data-lenis-prevent="">
              {items.map((it, k) => (
                <li key={it.id}>
                  <button
                    type="button"
                    className="dc-opt"
                    aria-current={k === active ? 'true' : undefined}
                    onClick={() => {
                      setMenu(false)
                      goTo(k)
                    }}
                  >
                    <span className="dc-optn">{pad(k + 1)}</span>
                    <span className="dc-optt">{it.title}</span>
                    <span className="dc-opty">{kicker?.(it, k).slice(-4)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {current ? (
        <div className="dc-head" key={'h' + active} aria-hidden="true">
          {kicker ? <p className="dc-kicker dc-in">{kicker(current, active)}</p> : null}
          <h2 className="dc-title dc-in">{current.title}</h2>
          <dl className="dc-dl">
            {current.credits.map((c, k) => (
              <div className="dc-row dc-in" key={c.label} style={{ ['--i' as string]: k + 1 } as React.CSSProperties}>
                <dt>{c.label}</dt>
                <dd>
                  {lines(c.value).map((v, j) => (
                    <span key={j}>{v}</span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      <div ref={stageRef} className="dc-stage">
        {items.map((item, i) => {
          const t = styleFor(i, E.a, E.b)
          const isActive = i === active
          const id = uid + 'd' + i
          return (
            <button
              key={item.id}
              ref={(el) => void (slideRefs.current[i] = el)}
              type="button"
              className="dc-slide"
              data-active={isActive ? '' : undefined}
              tabIndex={isActive ? 0 : -1}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}: ${item.title}`}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => onSlideClick(i)}
              style={
                {
                  transform: t.transform,
                  zIndex: t.zIndex,
                  opacity: t.opacity < 1 ? t.opacity : undefined,
                  visibility: t.hidden ? 'hidden' : undefined,
                  ['--dc-roll' as string]: t.roll,
                  ['--dc-glint' as string]: t.glint,
                } as React.CSSProperties
              }
            >
              <span className="dc-tilt">
                <span className="dc-shade" />
                <span className="dc-edge" />
                <span className="dc-disc">
                  <span className="dc-roll">
                    <span className="dc-idle">
                      <img src={item.src} alt={item.alt ?? item.title} draggable={false} loading={Math.abs(i - start) > 3 ? 'lazy' : undefined} decoding="async" width={640} height={640} />
                      <Print item={item} uid={id} />
                    </span>
                  </span>
                  <Hub uid={id} />
                  <span className="dc-sheen" />
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {current ? (
        <div className="dc-foot" key={'f' + active} data-dc-ui="">
          {current.summary ? <p className="dc-sum dc-in" style={{ ['--i' as string]: 3 } as React.CSSProperties}>{current.summary}</p> : null}
          <Link ref={linkRef} to={current.href} className="dc-cta dc-in" style={{ ['--i' as string]: 4 } as React.CSSProperties}>
            View event <ArrowUpRight size={16} strokeWidth={2} />
          </Link>
        </div>
      ) : null}

      {n > 1 ? (
        <div className="dc-ctl" data-dc-ui="">
          <button type="button" className="dc-btn" aria-label="Previous event" disabled={active <= 0} onClick={() => step(-1)}>
            <ArrowLeft size={16} strokeWidth={1.6} />
          </button>
          <span className="dc-count" aria-hidden="true">
            <b>{pad(active + 1)}</b> / {pad(n)}
          </span>
          <button type="button" className="dc-btn" aria-label="Next event" disabled={active >= n - 1} onClick={() => step(1)}>
            <ArrowRight size={16} strokeWidth={1.6} />
          </button>
        </div>
      ) : null}

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {current ? `Event ${active + 1} of ${n}: ${current.title}` : ''}
      </div>
    </div>
  )
}
