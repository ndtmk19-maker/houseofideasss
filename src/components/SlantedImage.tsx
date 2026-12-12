import type { CSSProperties } from 'react'
import { cn } from '../lib/cn'
import { Img } from './Img'

/**
 * Micro Club `src/components/featured-events/slanted-image.tsx`: the photo in a 975×1314 frame sheared vertically by a
 * slope of 2/3, so the left and right edges stay vertical and the top and bottom drop to the right. The outer box keeps
 * the 975×1966 footprint; only the slanted frame takes the pointer. Here the photo is counter-skewed inside the frame,
 * so the poster itself stays upright while its window slants.
 */
export function SlantedImage({ src, alt, className, style, sizes = 480 }: { src: string; alt: string; className?: string; style?: CSSProperties; sizes?: number }) {
  return (
    <div className={cn('slant', className)} style={style}>
      <div className="slant-frame" data-slot="slanted-frame">
        <Img src={src} alt={alt} width={sizes} />
      </div>
    </div>
  )
}
