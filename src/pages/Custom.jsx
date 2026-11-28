import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { useSeo } from '../hooks/useSeo'
import { useContent } from '../content/store'
import { getFaqs } from '../services/catalog'
import CustomCommission from '../components/CustomCommission'
import Reveal from '../components/Reveal'
import WhatsAppButton from '../components/WhatsAppButton'
import './Custom.css'

export default function Custom() {
  const c = useContent('custom_page')
  const seo = useContent('seo')
  useSeo(seo.customTitle, seo.customDescription)
  const { data: faqs } = useAsync(getFaqs, [])
  const [open, setOpen] = useState(0)
  return (
    <>
      <section className="custom-hero container">
        <Reveal>
          <span className="eyebrow">{c.eyebrow}</span>
          <h1>
            {c.title} {c.titleAccent && <em>{c.titleAccent}</em>}
          </h1>
          <p>{c.lead}</p>
        </Reveal>
      </section>

      <CustomCommission />

      {!!faqs?.length && (
        <section className="section container faq" id="faq">
          <Reveal className="faq__intro">
            <span className="eyebrow">{c.faqEyebrow}</span>
            <h2>{c.faqTitle}</h2>
            <p>{c.faqLead}</p>
            <WhatsAppButton kind="custom" message={c.faqMessage}>
              {c.faqCta}
            </WhatsAppButton>
          </Reveal>
          <div className="faq__list">
            {faqs.map((f, i) => (
              <div key={f.id} className={`faq__item ${open === i ? 'is-open' : ''}`}>
                <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                  <span>{f.question}</span>
                  <Plus size={20} />
                </button>
                <div className="faq__answer">
                  <p>{f.answer}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
