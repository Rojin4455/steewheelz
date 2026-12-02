import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowLeft, Hammer, Pause, Play, Snowflake, Sparkles } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { useReveal } from '../hooks/useReveal'
import { useSeo } from '../hooks/useSeo'
import { useContent } from '../content/store'
import Icon from '../components/Icon'
import { getCategories, getProducts } from '../services/catalog'
import { formatPrice } from '../lib/format'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import ProductGrid, { ProductGridSkeleton } from '../components/ProductGrid'
import ProductCard from '../components/ProductCard'
import CategoryCard from '../components/CategoryCard'
import WhatsAppButton from '../components/WhatsAppButton'
import CustomCommission from '../components/CustomCommission'
import { Emblem, FullLogo } from '../components/Logo'
import WinterLight from '../components/WinterLight'
import { isChristmasEdition } from '../config/season'
import './Home.css'

export default function Home() {
  const { data: featured } = useAsync(() => getProducts({ filter: 'featured' }), [])
  const { data: fresh } = useAsync(() => getProducts({ filter: 'new' }), [])
  const { data: categories } = useAsync(getCategories, [])
  const { data: all } = useAsync(() => getProducts(), [])

  const seo = useContent('seo')
  const t = useContent('home_sections')
  const spot = useContent('home_spotlight')
  useSeo(seo.homeTitle, seo.homeDescription)

  const catName = Object.fromEntries((categories ?? []).map((c) => [c.slug, c.name]))
  const spotlight =
    (spot.productSlug && all?.find((p) => p.slug === spot.productSlug)) ||
    all?.find((p) => p.badge === 'Limited') ||
    all?.[0]

  return (
    <>
      <Hero products={featured?.slice(0, 4) ?? []} />

      {/* Categories */}
      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow={t.collections_eyebrow}
            title={<Accent text={t.collections_title} accent={t.collections_titleAccent} />}
            subtitle={t.collections_subtitle}
            action={
              <Link to="/shop" className="link-underline">
                {t.collections_link} <ArrowRight />
              </Link>
            }
          />
          <div className="bento">
            {(categories ?? []).map((c, i) => (
              <Reveal key={c.slug} delay={i * 80} className={i === 0 ? 'bento__lg' : ''}>
                <CategoryCard category={c} size={i === 0 ? 'lg' : 'md'} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="section home-featured">
        <div className="container">
          <SectionHeading
            eyebrow={t.featured_eyebrow}
            title={t.featured_title}
            subtitle={t.featured_subtitle}
            action={
              <Link to="/shop" className="link-underline">
                {t.featured_link} <ArrowRight />
              </Link>
            }
          />
          {featured ? <ProductGrid products={featured.slice(0, 8)} /> : <ProductGridSkeleton />}
        </div>
      </section>

      {/* Story */}
      <Story images={(all ?? []).slice(0, 12)} />

      {/* Spotlight */}
      {spotlight && <Spotlight product={spotlight} categoryName={catName[spotlight.category]} copy={spot} />}

      {/* New arrivals carousel */}
      <section className="section">
        <div className="container">
          <NewArrivals products={fresh ?? []} catName={catName} copy={t} />
        </div>
      </section>

      <CustomCommission />

      <Promises />
    </>
  )
}

/* ------------------------------------------------------------------ */

/** Heading with an optional italic accent (both admin-editable). */
function Accent({ text, accent }) {
  return (
    <>
      {text} {accent && <span className="display-italic">{accent}</span>}
    </>
  )
}

function Hero({ products }) {
  const c = useContent('home_hero')
  const [active, setActive] = useState(0)
  const [snowEnabled, setSnowEnabled] = useState(true)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const activeIndex = active % (products.length || 1)
  const current = products[activeIndex]

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stopOnReducedMotion = (event) => {
      if (event.matches) setPlaying(false)
    }
    motion.addEventListener('change', stopOnReducedMotion)
    return () => motion.removeEventListener('change', stopOnReducedMotion)
  }, [])

  useEffect(() => {
    if (!playing || products.length < 2) return
    const timer = setInterval(() => setActive((a) => (a + 1) % products.length), 5200)
    return () => clearInterval(timer)
  }, [playing, products.length])

  return (
    <section className="hero grain">
      <div className="hero__glow" aria-hidden="true" />
      {isChristmasEdition && <WinterLight snow hidden={!snowEnabled} />}
      <div className="container hero__inner">
        <div className="hero__copy">
          <span className="hero__eyebrow">
            {isChristmasEdition ? <Snowflake size={15} /> : <Sparkles size={14} />}
            {isChristmasEdition ? 'Christmas Edition' : c.eyebrow}
          </span>
          <h1 className="hero__title">
            {c.title}
            {c.titleAccent && (
              <>
                <br />
                <em>{c.titleAccent}</em>
              </>
            )}
          </h1>
          <p className="hero__lead">{c.lead}</p>
          <div className="hero__ctas">
            <Link to="/shop" className="btn btn--sun btn--lg">
              <span>{c.primaryCta}</span>
              <ArrowRight className="arrow" />
            </Link>
            <WhatsAppButton variant="ghost" size="lg" kind="custom" message={c.secondaryMessage}>
              {c.secondaryCta}
            </WhatsAppButton>
          </div>
          <dl className="hero__stats">
            {c.stats.map((st, i) => (
              <div key={i}>
                <dt>{st.value}</dt>
                <dd>{st.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="hero__visual">
          <div className="hero__sun" />
          <div className="hero__orbit hero__orbit--1">
            <span />
          </div>
          <div className="hero__orbit hero__orbit--2">
            <span />
          </div>

          <div className="hero__frame">
            {products.map((p, i) => (
              <img
                key={p.id}
                src={p.images[3]?.src ?? p.cover}
                alt={i === activeIndex ? p.name : ''}
                className={i === activeIndex ? 'is-active' : ''}
              />
            ))}
          </div>

          {current && (
            <Link to={`/product/${current.slug}`} className="hero__card" key={current.id}>
              <span className="hero__card-thumb">
                <img src={current.cover} alt="" />
              </span>
              <span className="hero__card-text">
                <small>{current.badge ?? 'Featured'}</small>
                <strong>{current.name}</strong>
                <span>{formatPrice(current.price)}</span>
              </span>
              <span className="hero__card-go">
                <ArrowRight size={18} />
              </span>
            </Link>
          )}

          <div className="hero__seal">
            <FullLogo width={170} alt="Steewheelz" fetchPriority="high" />
          </div>

          <div className="hero__chip">
            <Hammer size={15} /> {c.chip}
          </div>

          {products.length > 1 && (
            <div className="hero__dots" role="group" aria-label="Featured models">
              <button
                type="button"
                className="hero__rotation"
                aria-label={playing ? 'Pause featured models' : 'Play featured models'}
                onClick={() => setPlaying((value) => !value)}
              >
                {playing ? <Pause size={14} /> : <Play size={14} />}
              </button>
              {products.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={i === activeIndex}
                  aria-label={p.name}
                  className={i === activeIndex ? 'is-active' : ''}
                  onClick={() => {
                    setPlaying(false)
                    setActive(i)
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      <CraftRuler />
      {isChristmasEdition && (
        <button type="button" className="hero__snow-toggle" onClick={() => setSnowEnabled((enabled) => !enabled)}>
          <Snowflake size={13} aria-hidden="true" />
          {snowEnabled ? 'Hide snowfall' : 'Show snowfall'}
        </button>
      )}
    </section>
  )
}

const RULER_MARKS = [0, 6, 12, 18, 24, 30, 36]

function CraftRuler() {
  const [ref, visible] = useReveal({ threshold: 0.4 })
  const { items } = useContent('home_craft')
  return (
    <div ref={ref} className={`container craft ${visible ? 'is-visible' : ''}`}>
      <ul className="craft__items">
        {items.map((c, i) => (
          <li key={i} style={{ '--i': i }}>
            <span className="craft__icon">
              <Icon name={c.icon} size={18} strokeWidth={1.75} />
            </span>
            <div>
              <strong>{c.title}</strong>
              <small>{c.text}</small>
            </div>
          </li>
        ))}
      </ul>

      <div className="craft__ruler" aria-hidden="true">
        <div className="craft__ticks" />
        <div className="craft__labels">
          {RULER_MARKS.map((m) => (
            <span key={m} style={{ left: `${(m / 36) * 100}%` }}>
              {m}
              {m === 36 && <em> cm</em>}
            </span>
          ))}
        </div>
        <span className="craft__marker">
          <b>1 : 64</b>
        </span>
      </div>
    </div>
  )
}

function Story({ images }) {
  const c = useContent('home_story')
  // Two distinct photos from whatever is in the catalogue — real photos first
  // (placeholder art is a data: URI), spreading across products when possible.
  const pool = images
    .flatMap((p) => p.images.map((img, i) => ({ src: img.src, name: p.name, rank: i, real: !img.src.startsWith('data:') })))
    .sort((x, y) => Number(y.real) - Number(x.real) || x.rank - y.rank)
  const a = pool[0]
  const b = pool.find((ph) => ph !== a && ph.name !== a?.name) ?? pool[1]
  return (
    <section className="section story">
      <div className="container story__inner">
        <Reveal className="story__media">
          {a && <img className="story__img story__img--a" src={a.src} alt={a.name} loading="lazy" />}
          {b && <img className="story__img story__img--b" src={b.src} alt={b.name} loading="lazy" />}
          <div className="story__stamp">
            <Emblem festive size={96} loading="lazy" />
          </div>
        </Reveal>

        <div className="story__copy">
          <SectionHeading eyebrow={c.eyebrow} title={<Accent text={c.title} accent={c.titleAccent} />} subtitle={c.subtitle} />
          <ol className="steps">
            {c.steps.map((s, i) => (
              <Reveal as="li" key={i} delay={i * 90} className="steps__item">
                <span className="steps__icon">
                  <Icon name={s.icon} size={20} />
                </span>
                <div>
                  <h3>
                    <span>{String(i + 1).padStart(2, '0')}</span> {s.title}
                  </h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
          <Link to="/about" className="link-underline">
            {c.link} <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  )
}

function Spotlight({ product, categoryName, copy }) {
  const specs = Object.entries(product.specs).slice(0, 4)
  return (
    <section className="spotlight grain">
      <div className="container spotlight__inner">
        <Reveal className="spotlight__media">
          <img src={(product.images[1] ?? product.images[0]).src} alt={product.name} loading="lazy" />
          <span className="spotlight__ribbon">{product.specs.Edition ?? copy.ribbon}</span>
        </Reveal>
        <Reveal className="spotlight__copy" delay={120}>
          <span className="eyebrow">Spotlight · {categoryName}</span>
          <h2>{product.name}</h2>
          <p>{product.description[0] ?? product.shortDescription}</p>
          <dl className="spotlight__specs">
            {specs.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="spotlight__price">{formatPrice(product.price)}</div>
          <div className="spotlight__ctas">
            <WhatsAppButton product={product} size="lg">
              {copy.cta}
            </WhatsAppButton>
            <Link to={`/product/${product.slug}`} className="btn btn--ghost-light btn--lg">
              <span>View details</span>
              <ArrowRight className="arrow" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

function NewArrivals({ products, catName, copy }) {
  const track = useRef(null)
  const scroll = (d) => {
    const el = track.current
    if (!el) return
    el.scrollBy({ left: d * (el.clientWidth * 0.8), behavior: 'smooth' })
  }
  return (
    <>
      <SectionHeading
        eyebrow={copy.new_eyebrow}
        title={copy.new_title}
        subtitle={copy.new_subtitle}
        action={
          <div className="carousel-nav">
            <button onClick={() => scroll(-1)} aria-label="Scroll left">
              <ArrowLeft size={20} />
            </button>
            <button onClick={() => scroll(1)} aria-label="Scroll right">
              <ArrowRight size={20} />
            </button>
          </div>
        }
      />
      <div className="carousel" ref={track}>
        {products.map((p) => (
          <div className="carousel__item" key={p.id}>
            <ProductCard product={p} categoryName={catName[p.category]} />
          </div>
        ))}
        <Link to="/shop?filter=new" className="carousel__more">
          <span>See all new arrivals</span>
          <ArrowRight size={22} />
        </Link>
      </div>
    </>
  )
}

function Promises() {
  const { items } = useContent('home_promises')
  return (
    <section className="promises">
      <div className="container promises__grid">
        {items.map((it, i) => (
          <Reveal key={i} delay={i * 80} className="promise">
            <span className="promise__icon">
              <Icon name={it.icon} size={22} />
            </span>
            <div>
              <h3>{it.title}</h3>
              <p>{it.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
