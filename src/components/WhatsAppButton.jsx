import WhatsAppIcon from './WhatsAppIcon'
import { productWhatsappLink, whatsappLink } from '../lib/whatsapp'
import { useContent } from '../content/store'
import { logEnquiry } from '../lib/enquiries'

/**
 * Opens WhatsApp with a pre-filled message.
 * Pass `product` for a product enquiry, or `message` for a custom one.
 * `kind` tags the logged enquiry ('general' | 'custom'); product clicks log as 'product'.
 */
export default function WhatsAppButton({
  product,
  intent = 'buy',
  message,
  children = 'Enquire on WhatsApp',
  className = '',
  size,
  variant = 'wa',
  kind = 'general',
  onClick,
  ...rest
}) {
  useContent('settings') // re-render when the WhatsApp number/greeting changes
  const href = product ? productWhatsappLink(product, { intent }) : whatsappLink(message)
  const cls = ['btn', `btn--${variant}`, size && `btn--${size}`, className].filter(Boolean).join(' ')
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cls}
      onClick={(e) => {
        logEnquiry({ kind, intent: product ? intent : undefined, product })
        onClick?.(e)
      }}
      {...rest}
    >
      <WhatsAppIcon />
      <span>{children}</span>
    </a>
  )
}
