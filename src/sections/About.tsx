import { motion, useScroll, useSpring } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { RevealText } from "../components/RevealText";
import { cn } from "../lib/cn";
import { useReducedMotion } from "../lib/motion";

/**
 * "Who we are": a vertical zigzag. Each part of the club's welcome text sits beside a stack of the club's photos
 * pinned like polaroids, alternating sides down the page. Clicking a stack brings the next photo to the front.
 */
const PARAGRAPHS = [
  "Welcome to House Of Ideas at Algiers University 3.",
  "We are a club dedicated to teaching through insightful events and engaging workshops.",
  "Our mission is to create a space where students can acquire and enhance their skills and become a better version of themselves.",
];

/** The club's own photos (public/photos, 900×600 WebP), four per row. */
const PHOTOS = Array.from(
  { length: 12 },
  (_, i) => `${import.meta.env.BASE_URL}photos/club-${String(i + 1).padStart(2, "0")}.webp`,
);
const PER_ROW = PHOTOS.length / PARAGRAPHS.length;

/** Resting pose of each depth in a stack: the front print, then the ones peeking out behind it. */
const POSES = [
  { x: 0, y: 0, r: -2, s: 1 },
  { x: 7, y: -3, r: 5, s: 0.96 },
  { x: -7, y: -5, r: -8, s: 0.93 },
  { x: 2, y: -8, r: 10, s: 0.9 },
];

const pad2 = (n: number) => String(n).padStart(2, "0");

function PolaroidStack({
  photos,
  row,
  side,
}: {
  photos: string[];
  row: number;
  side: "left" | "right";
}) {
  const [front, setFront] = useState(0);
  const reduce = useReducedMotion();
  const n = photos.length;
  const next = () => setFront((f) => (f + 1) % n);
  const flip = side === "right" ? -1 : 1;

  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      {/* untransformed anchor where the string meets the peg (the stack itself animates in) */}
      <span
        data-peg
        aria-hidden="true"
        className="pointer-events-none absolute top-[-4px] left-1/2"
      />
      <motion.div
        className="relative w-full"
        initial={reduce ? false : { opacity: 0, x: -80 * flip, rotate: -6 * flip }}
        whileInView={{ opacity: 1, x: 0, rotate: 0 }}
        viewport={{ once: true, margin: "-15% 0px" }}
        transition={{ type: "spring", stiffness: 70, damping: 14 }}
      >
        <button
          type="button"
          onClick={next}
          aria-label={`Show next photo (${front + 1} of ${n})`}
          className="group relative block aspect-[4/3.6] w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-gold"
        >
          {photos.map((src, i) => {
            const depth = (i - front + n) % n;
            const p = POSES[depth] ?? POSES[POSES.length - 1];
            return (
              <motion.div
                key={src}
                className="absolute inset-0 origin-top"
                style={{ zIndex: n - depth }}
                animate={{
                  x: `${p.x * flip}%`,
                  y: `${p.y}%`,
                  rotate: p.r * flip,
                  scale: p.s,
                  filter: depth ? "brightness(.6) saturate(.6)" : "brightness(1) saturate(1)",
                }}
                transition={
                  reduce ? { duration: 0 } : { type: "spring", stiffness: 160, damping: 18 }
                }
              >
                <div className="relative h-full bg-paper p-[3.5%] pb-0 shadow-[0_1px_2px_rgba(0,0,0,.3),0_30px_50px_-20px_rgba(0,0,0,.9)] transition-transform duration-500 ease-[var(--ease-out-quart)] group-hover:-rotate-1">
                  <div className="relative aspect-[4/3] overflow-hidden bg-night-high">
                    <img
                      src={src}
                      alt={depth === 0 ? `House of Ideas club moment ${row * n + i + 1}` : ""}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 size-full object-cover"
                    />
                  </div>
                  <div className="flex h-[clamp(36px,4vw,52px)] items-center justify-between px-1 font-mono text-[11px] tracking-[0.14em] text-ink-mute uppercase">
                    <span>House of Ideas</span>
                    <span className="text-violet">{pad2(row * n + i + 1)}</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
          {/* the gold peg holding the stack */}
          <span
            aria-hidden="true"
            className="absolute top-[-14px] left-1/2 z-50 h-[30px] w-[11px] -translate-x-1/2 rounded-[2px] bg-[linear-gradient(90deg,var(--color-amber),var(--color-gold)_45%,#b88a00)] shadow-[0_3px_5px_rgba(0,0,0,.5)]"
          />
        </button>
        <p
          className={cn(
            "mt-6 flex items-center gap-3 font-mono text-[12px] tracking-[0.14em] text-mute uppercase",
            side === "right" ? "justify-end" : "justify-start",
          )}
          aria-hidden="true"
        >
          <span>
            <b className="font-medium text-gold">{pad2(front + 1)}</b> / {pad2(n)}
          </span>
          <span className="h-px w-8 bg-[var(--line-strong)]" />
          <span>Tap to shuffle</span>
        </p>
      </motion.div>
    </div>
  );
}

/** The string the stacks hang from: sagging from the edge, through each peg in turn, and off the other edge. */
function HangingString({ container }: { container: React.RefObject<HTMLDivElement | null> }) {
  const [box, setBox] = useState({ w: 0, h: 0, d: "" });
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: container, offset: ["start 0.8", "end 0.6"] });
  const draw = useSpring(scrollYProgress, { stiffness: 90, damping: 24, restDelta: 0.001 });

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const pts = Array.from(el.querySelectorAll<HTMLElement>("[data-peg]")).map((a) => {
        const b = a.getBoundingClientRect();
        return { x: b.left - r.left, y: b.top - r.top };
      });
      if (!pts.length) return;
      const w = r.width;
      // run in from beyond the edge opposite the first peg's neighbour, and out past the far edge after the last
      const first = pts[0];
      const last = pts[pts.length - 1];
      const all = [
        { x: first.x < w / 2 ? -40 : w + 40, y: first.y - 90 },
        ...pts,
        { x: last.x < w / 2 ? w + 40 : -40, y: last.y + 140 },
      ];
      let d = `M${all[0].x.toFixed(1)} ${all[0].y.toFixed(1)}`;
      for (let i = 1; i < all.length; i++) {
        const a = all[i - 1];
        const b = all[i];
        const sag = Math.min(180, Math.abs(b.y - a.y) * 0.35 + Math.abs(b.x - a.x) * 0.12);
        d += ` Q${((a.x + b.x) / 2).toFixed(1)} ${(Math.max(a.y, b.y) + sag).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      }
      setBox({ w, h: r.height, d });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [container]);

  if (!box.d) return null;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible"
      width={box.w}
      height={box.h}
    >
      <motion.path
        d={box.d}
        fill="none"
        stroke="rgb(236 231 243 / 0.42)"
        strokeWidth="1.5"
        strokeLinecap="round"
        style={{ pathLength: reduce ? 1 : draw }}
      />
    </svg>
  );
}

export function About() {
  const rows = useRef<HTMLDivElement>(null);
  return (
    <section
      id="about"
      data-act="about"
      aria-labelledby="about-title"
      className="relative overflow-hidden pt-[14vh] pb-[12vh]"
    >
      <div className="shell">
        <p className="t-eyebrow text-gold" data-reveal>
          01 — About the club
        </p>
        <h2
          id="about-title"
          className="t-act mt-4 max-w-[12ch]"
          data-reveal
          style={{ "--d": "80ms" } as CSSProperties}
        >
          Who we are
        </h2>
        <div ref={rows} className="relative mt-16 flex flex-col gap-24 lg:mt-24 lg:gap-36">
          <HangingString container={rows} />
          {PARAGRAPHS.map((p, row) => {
            const side = row % 2 === 0 ? "left" : "right";
            return (
              <div key={p} className="relative grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
                <div className={cn(side === "right" && "lg:order-2")}>
                  <PolaroidStack
                    photos={PHOTOS.slice(row * PER_ROW, (row + 1) * PER_ROW)}
                    row={row}
                    side={side}
                  />
                </div>
                <div className={cn(side === "right" && "lg:order-1 lg:text-right")}>
                  <p
                    className="font-mono text-[12px] tracking-[0.14em] text-gold uppercase"
                    aria-hidden="true"
                  >
                    {pad2(row + 1)} / {pad2(PARAGRAPHS.length)}
                  </p>
                  <RevealText
                    text={p}
                    className={cn(
                      "mt-5 font-display leading-[1.15] font-medium tracking-[-0.02em] text-white",
                      row === 0 ? "text-[clamp(28px,3.4vw,52px)]" : "text-[clamp(22px,2.4vw,36px)]",
                      side === "right" && "lg:ml-auto",
                      "max-w-[22ch]",
                    )}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
