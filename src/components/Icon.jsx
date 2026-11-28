import { Sparkles } from 'lucide-react'
import { ICONS } from '../content/icons'

/** Renders an icon from the curated set by name (falls back to Sparkles). */
export default function Icon({ name, ...props }) {
  const Cmp = ICONS[name] ?? Sparkles
  return <Cmp {...props} />
}
