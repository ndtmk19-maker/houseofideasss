import { useState, type ImgHTMLAttributes } from 'react'
import { cld, srcSet } from '../lib/cld'
import { cn } from '../lib/cn'

/** A lazy, Cloudinary-resized image that fades in once decoded. */
export function Img({ src, width = 960, widths, className, alt, eager, ...rest }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width'> & { src: string; width?: number; widths?: number[]; eager?: boolean }) {
  const [ok, setOk] = useState(false)
  return (
    <img
      {...rest}
      alt={alt}
      src={cld(src, width)}
      srcSet={widths ? srcSet(src, widths) : undefined}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={() => setOk(true)}
      className={cn('transition-opacity duration-700', ok ? 'opacity-100' : 'opacity-0', className)}
    />
  )
}
