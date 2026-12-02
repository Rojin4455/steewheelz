import Reveal from './Reveal'
import WhatsAppButton from './WhatsAppButton'
import Icon from './Icon'
import { Emblem } from './Logo'
import { useContent } from '../content/store'
import './CustomCommission.css'

export default function CustomCommission() {
  const c = useContent('commission')
  return (
    <section className="custom" id="custom">
      <div className="container">
        <div className="custom__panel">
          <div className="custom__copy">
            <span className="eyebrow custom__eyebrow">{c.eyebrow}</span>
            <h2>
              {c.title}
              {c.titleAccent && (
                <>
                  <br />
                  <em>{c.titleAccent}</em>
                </>
              )}
            </h2>
            <p>{c.body}</p>
            <WhatsAppButton size="lg" kind="custom" message={c.message}>
              {c.cta}
            </WhatsAppButton>
          </div>
          <ol className="custom__steps">
            {c.steps.map((s, i) => (
              <Reveal as="li" key={i} delay={i * 100}>
                <span className="custom__num">{i + 1}</span>
                <div>
                  <h3>
                    <Icon name={s.icon} size={18} /> {s.title}
                  </h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
          <Emblem festive size={340} className="custom__mascot" loading="lazy" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
