import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, Copy, MessageCircleQuestion, ArrowRight } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { useSeo } from '../hooks/useSeo'
import { useContent } from '../content/store'
import Icon from '../components/Icon'
import { getCategoryBySlug, getProductBySlug, getRelatedProducts } from '../services/catalog'
import Gallery from '../components/Gallery'
import Breadcrumbs from '../components/Breadcrumbs'
import Price from '../components/Price'
import WhatsAppButton from '../components/WhatsAppButton'
import ProductGrid from '../components/ProductGrid'
import SectionHeading from '../components/SectionHeading'
import NotFound from './NotFound'
import { SITE } from '../config/site'
import './ProductDetail.css'

export default function ProductDetail() {
  const { slug } = useParams()
  const { data: product, loading } = useAsync(() => getProductBySlug(slug), [slug])
  const { data: category } = useAsync(async () => (product ? getCategoryBySlug(product.category) : null), [product])
  const { data: related } = useAsync(async () => (product ? getRelatedProducts(product) : []), [product])
  const [tab, setTab] = useState('details')
  const [copied, setCopied] = useState(false)

  const c = useContent('product_page')
  useSeo(
    product && (product.seoTitle || `${product.name} — ${SITE.name}`),
    product && (product.seoDescription || product.shortDescription),
  )

  if (loading && !product) return <div className="container pdp-loading skeleton" />
  if (!product) return <NotFound />

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }

  const inStock = product.availability === 'In stock'

  return (
    <>
      <section className="container pdp">
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/' },
            { label: 'Shop', to: '/shop' },
            ...(category ? [{ label: category.name, to: `/shop/${category.slug}` }] : []),
            { label: product.name },
          ]}
        />

        <div className="pdp__grid">
          <div className="pdp__gallery">
            <Gallery images={product.images} name={product.name} badge={product.badge} />
          </div>

          <div className="pdp__info">
            <div className="pdp__sticky">
              <div className="pdp__top">
                {category && (
                  <Link to={`/shop/${category.slug}`} className="pdp__cat">
                    {category.name}
                  </Link>
                )}
                <span className="pdp__sku">{product.sku}</span>
              </div>

              <h1 className="pdp__title">{product.name}</h1>
              <p className="pdp__short">{product.shortDescription}</p>

              <div className="pdp__price-row">
                <Price value={product.price} compareAt={product.compareAtPrice} className="pdp__price" />
                <span className={`pdp__stock ${inStock ? 'is-in' : ''}`}>
                  {product.availability}
                  {!inStock && product.specs['Build time'] && <small> · ships in {product.specs['Build time']}</small>}
                </span>
              </div>

              <ul className="pdp__highlights">
                {product.highlights.map((h) => (
                  <li key={h}>
                    <Check size={16} /> {h}
                  </li>
                ))}
              </ul>

              <div className="pdp__quick">
                {[
                  ['Scale', product.specs.Scale],
                  ['Size', product.specs.Dimensions],
                  ['Lighting', product.specs.Lighting?.split(' ')[0]],
                ]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k}>
                      <span>{k}</span>
                      <strong>{v}</strong>
                    </div>
                  ))}
              </div>

              <div className="pdp__ctas">
                <WhatsAppButton product={product} intent="buy" size="lg" className="btn--block">
                  Buy now on WhatsApp
                </WhatsAppButton>
                <div className="pdp__ctas-row">
                  <WhatsAppButton product={product} intent="ask" variant="ghost" className="pdp__ask">
                    Ask a question
                  </WhatsAppButton>
                  <button className="btn btn--ghost pdp__copy" onClick={copyLink} aria-live="polite">
                    {copied ? <Check size={18} /> : <Copy size={18} />}
                    <span>{copied ? 'Link copied' : 'Copy link'}</span>
                  </button>
                </div>
                <p className="pdp__note">
                  <MessageCircleQuestion size={16} /> {c.buyNote}
                </p>
              </div>

              <ul className="pdp__trust">
                {c.trust.map((t, i) => (
                  <li key={i}>
                    <Icon name={t.icon} size={18} />
                    <span>
                      <strong>{t.strong}</strong> {t.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="container pdp-tabs">
        <div className="tabs" role="tablist">
          {[
            ['details', 'The story'],
            ['specs', 'Specifications'],
            ['care', 'Shipping & care'],
          ].map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'is-active' : ''} onClick={() => setTab(k)}>
              {label}
            </button>
          ))}
        </div>

        <div className="tabs__panel" key={tab}>
          {tab === 'details' && (
            <div className="pdp-story">
              <div>
                {product.description.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              <img src={product.images[2]?.src ?? product.cover} alt={`${product.name} close-up`} loading="lazy" />
            </div>
          )}
          {tab === 'specs' && (
            <dl className="specs">
              {Object.entries(product.specs).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              <div>
                <dt>Product code</dt>
                <dd>{product.sku}</dd>
              </div>
            </dl>
          )}
          {tab === 'care' && (
            <div className="care">
              {[
                ['Shipping', c.shipping],
                ['Care', c.care],
                ['Payment', c.payment],
              ].map(([h, text]) => (
                <div key={h}>
                  <h3>{h}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {related?.length > 0 && (
        <section className="section--tight pdp-related">
          <div className="container">
            <SectionHeading
              eyebrow={c.relatedEyebrow}
              title={c.relatedTitle}
              action={
                <Link to="/shop" className="link-underline">
                  Shop all <ArrowRight />
                </Link>
              }
            />
            <ProductGrid products={related} />
          </div>
        </section>
      )}

      <div className="pdp-mobilebar">
        <div>
          <small>{product.name}</small>
          <Price value={product.price} />
        </div>
        <WhatsAppButton product={product} size="sm">
          Buy on WhatsApp
        </WhatsAppButton>
      </div>
    </>
  )
}
