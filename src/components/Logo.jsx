import { BRAND, storefrontBrand } from '../config/brand'
import './Logo.css'

/** Mascot emblem only (no lettering). `size` = rendered height in px. */
export function Emblem({ size = 120, small = false, festive = false, className = '', alt = '', ...rest }) {
  const assets = festive ? storefrontBrand : BRAND
  const w = Math.round(size * assets.ratio.emblem)
  return (
    <img
      className={`brand-emblem ${className}`}
      src={small ? assets.emblemSm : assets.emblem}
      width={w}
      height={size}
      alt={alt}
      draggable="false"
      {...rest}
    />
  )
}

/** Script wordmark only. `height` = rendered height in px. */
export function Wordmark({ height = 40, small = false, festive = false, className = '', alt = BRAND.name, ...rest }) {
  const assets = festive ? storefrontBrand : BRAND
  return (
    <img
      className={`brand-wordmark ${className}`}
      src={small ? assets.wordmarkSm : assets.wordmark}
      width={Math.round(height * assets.ratio.wordmark)}
      height={height}
      alt={alt}
      draggable="false"
      {...rest}
    />
  )
}

/** Complete storefront logo (mascot + lettering). `width` in px. */
export function FullLogo({ width = 200, className = '', alt = BRAND.name, ...rest }) {
  return (
    <img
      className={`brand-full ${className}`}
      src={storefrontBrand.full}
      width={width}
      height={Math.round(width / storefrontBrand.ratio.full)}
      alt={alt}
      draggable="false"
      {...rest}
    />
  )
}

/** Navigation lockup: compact emblem + wordmark side by side. */
export default function LogoLockup({ className = '' }) {
  return (
    <span className={`lockup ${className}`}>
      <Emblem size={52} small festive className="lockup__emblem" />
      <Wordmark height={30} small festive className="lockup__word" alt="" />
      <span className="sr-only">{BRAND.name}</span>
    </span>
  )
}
