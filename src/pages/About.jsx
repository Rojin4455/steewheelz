import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { useSeo } from '../hooks/useSeo'
import { useContent } from '../content/store'
import { getProducts } from '../services/catalog'
import Reveal from '../components/Reveal'
import CustomCommission from '../components/CustomCommission'
import './About.css'

export default function About() {
  const c = useContent('about_page')
  const seo = useContent('seo')
  useSeo(seo.aboutTitle, seo.aboutDescription)
  const { data: products } = useAsync(() => getProducts({ filter: 'featured' }), [])
  const pics = (products ?? []).slice(0, 3)
  return (
    <>
      <section className="about-hero grain">
        <div className="container about-hero__inner">
          <Reveal>
            <span className="eyebrow">{c.eyebrow}</span>
            <h1>
              {c.title}
              {c.titleAccent && (
                <>
                  <br />
                  <em>{c.titleAccent}</em>
                </>
              )}
            </h1>
          </Reveal>
          <Reveal delay={120} className="about-hero__lead">
            {c.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </Reveal>
        </div>
        <div className="container about-strip">
          {pics.map((p, i) => (
            <Reveal key={p.id} delay={i * 120} className="about-strip__item">
              <img src={(p.images[i % 2 ? 1 : 3] ?? p.images[0]).src} alt={p.name} loading="lazy" />
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section container about-values">
        <Reveal className="about-values__intro">
          <span className="eyebrow">{c.valuesEyebrow}</span>
          <h2>{c.valuesTitle}</h2>
        </Reveal>
        <div className="about-values__list">
          {c.values.map((v, i) => (
            <Reveal key={i} delay={i * 100} className="value">
              <span className="value__num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{v.title}</h3>
              <p>{v.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <CustomCommission />

      <section className="section--tight container about-end">
        <h2>{c.endTitle}</h2>
        <Link to="/shop" className="btn btn--sun btn--lg">
          <span>{c.endCta}</span>
          <ArrowRight className="arrow" />
        </Link>
      </section>
    </>
  )
}
