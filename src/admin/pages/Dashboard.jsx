import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Boxes, FileText, FolderTree, HelpCircle, ImageOff, Inbox, PencilLine, Plus, Star } from 'lucide-react'
import { getDashboard } from '../../services/admin'
import { timeAgo, useLoad } from '../lib'
import { Badge, Card, EmptyState, ErrorBanner, PageHeader, Skeleton } from '../ui/Kit'

const ENTITY = { products: 'Product', categories: 'Category', product_images: 'Photo', faqs: 'FAQ', site_content: 'Content' }
const KIND = { product: 'Product', general: 'General', custom: 'Custom build' }

export default function Dashboard() {
  const { data, loading, error, reload } = useLoad(getDashboard)
  const c = data?.counts

  const stats = [
    { label: 'Published products', value: c?.published, icon: Boxes, to: '/admin/products', sub: c ? `${c.drafts} draft${c.drafts === 1 ? '' : 's'}` : '' },
    { label: 'New enquiries', value: c?.newEnquiries, icon: Inbox, to: '/admin/enquiries?status=new', sub: c ? `${c.monthEnquiries} in the last 30 days` : '', accent: c?.newEnquiries > 0 },
    { label: 'Featured on home', value: c?.featured, icon: Star, to: '/admin/products?filter=featured', sub: 'Hero & favourites' },
    { label: 'Categories', value: c?.categories, icon: FolderTree, to: '/admin/categories', sub: c ? `${c.faqs} published FAQs` : '' },
  ]

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="What’s happening on the Steewheelz website."
        actions={
          <>
            <Link to="/admin/content/home_hero" className="a-btn a-btn--ghost">
              <FileText size={16} /> Edit pages
            </Link>
            <Link to="/admin/products/new" className="a-btn a-btn--primary">
              <Plus size={16} /> Add product
            </Link>
          </>
        }
      />
      <ErrorBanner error={error} onRetry={reload} />

      <div className="a-stats">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className={`a-stat ${s.accent ? 'is-accent' : ''}`}>
            <span className="a-stat__icon">
              <s.icon size={18} />
            </span>
            <span className="a-stat__label">{s.label}</span>
            {loading ? <Skeleton h={34} w={60} /> : <strong className="a-stat__value">{s.value ?? '—'}</strong>}
            <small>{s.sub}</small>
          </Link>
        ))}
      </div>

      <div className="a-dash-grid">
        <Card title="Enquiries" description="WhatsApp button clicks per day, last 30 days" className="a-dash-chart">
          {loading ? <Skeleton h={180} /> : <EnquiryChart days={data?.enquiriesByDay ?? []} />}
        </Card>

        <Card title="Most enquired" description="Last 30 days">
          {loading ? (
            <Skeleton h={160} />
          ) : data?.topProducts.length ? (
            <ol className="a-rank">
              {data.topProducts.map((p, i) => (
                <li key={p.name}>
                  <span className="a-rank__n">{i + 1}</span>
                  <span className="a-rank__name">{p.name}</span>
                  <strong>{p.count}</strong>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No product enquiries yet">They’ll appear here as customers tap “Buy on WhatsApp”.</EmptyState>
          )}
        </Card>

        <Card
          title="Recent enquiries"
          actions={
            <Link to="/admin/enquiries" className="a-link">
              View all <ArrowRight size={14} />
            </Link>
          }
        >
          {loading ? (
            <Skeleton h={180} />
          ) : data?.recentEnquiries.length ? (
            <ul className="a-feed">
              {data.recentEnquiries.map((e) => (
                <li key={e.id}>
                  <Badge tone={e.status === 'new' ? 'sun' : e.status === 'contacted' ? 'info' : 'good'}>{e.status[0].toUpperCase() + e.status.slice(1)}</Badge>
                  <span className="a-feed__text">
                    {e.product_name ?? KIND[e.kind]}
                    <small>{KIND[e.kind]}</small>
                  </span>
                  <time>{timeAgo(e.created_at)}</time>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Inbox} title="No enquiries yet" />
          )}
        </Card>

        <Card
          title="Recent activity"
          actions={
            <Link to="/admin/activity" className="a-link">
              Full log <ArrowRight size={14} />
            </Link>
          }
        >
          {loading ? (
            <Skeleton h={180} />
          ) : data?.activity.length ? (
            <ul className="a-feed">
              {data.activity.map((a) => (
                <li key={a.id}>
                  <span className={`a-dot a-dot--${a.action}`} />
                  <span className="a-feed__text">
                    {a.label ?? ENTITY[a.entity]}
                    <small>
                      {ENTITY[a.entity] ?? a.entity} {a.action}
                    </small>
                  </span>
                  <time>{timeAgo(a.created_at)}</time>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={PencilLine} title="No changes yet">Edits you make in the admin will be listed here.</EmptyState>
          )}
        </Card>

        {!!data?.missingPhotos.length && (
          <Card title="Needs photos" description="Published products still showing placeholder art" className="a-dash-wide">
            <div className="a-chips">
              {data.missingPhotos.map((p) => (
                <Link key={p.id} to={`/admin/products/${p.id}#photos`} className="a-chip">
                  <ImageOff size={14} /> {p.name}
                </Link>
              ))}
            </div>
          </Card>
        )}

        <Card title="Quick links" className="a-dash-wide">
          <div className="a-quick">
            {[
              ['Home page hero', '/admin/content/home_hero'],
              ['Contact & WhatsApp', '/admin/content/settings'],
              ['FAQs', '/admin/faqs'],
              ['SEO', '/admin/content/seo'],
            ].map(([label, to]) => (
              <Link key={to} to={to}>
                {label === 'FAQs' ? <HelpCircle size={16} /> : <FileText size={16} />} {label} <ArrowRight size={14} />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}

/** Single-series bar chart: one hue, thin bars, hover tooltip, table for screen readers. */
function EnquiryChart({ days }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(1, ...days.map((d) => d.count))
  const total = days.reduce((s, d) => s + d.count, 0)
  const W = 600
  const H = 160
  const gap = 2
  const bw = W / days.length - gap
  const ticks = [0, Math.ceil(max / 2), max].filter((v, i, a) => a.indexOf(v) === i)
  const fmt = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

  return (
    <div className="a-chart">
      <div className="a-chart__total">
        <strong>{total}</strong> enquiries
      </div>
      <div className="a-chart__plot">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          {ticks.map((t) => (
            <line key={t} x1="0" x2={W} y1={H - (t / max) * (H - 8)} y2={H - (t / max) * (H - 8)} className="a-chart__grid" />
          ))}
          {days.map((d, i) => {
            const h = d.count ? Math.max(3, (d.count / max) * (H - 8)) : 0
            const x = i * (bw + gap)
            return (
              <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={x} y="0" width={bw + gap} height={H} fill="transparent" />
                {h > 0 && (
                  <path
                    className={`a-chart__bar ${hover === i ? 'is-hover' : ''}`}
                    d={`M${x},${H} V${H - h + Math.min(4, h)} Q${x},${H - h} ${x + Math.min(4, bw / 2)},${H - h} H${x + bw - Math.min(4, bw / 2)} Q${x + bw},${H - h} ${x + bw},${H - h + Math.min(4, h)} V${H} Z`}
                  />
                )}
              </g>
            )
          })}
        </svg>
        <div className="a-chart__yaxis" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} style={{ bottom: `${(t / max) * ((H - 8) / H) * 100}%` }}>
              {t}
            </span>
          ))}
        </div>
        {hover !== null && (
          <div className="a-chart__tip" style={{ left: `${((hover + 0.5) / days.length) * 100}%` }}>
            <strong>{days[hover].count}</strong> {days[hover].count === 1 ? 'enquiry' : 'enquiries'}
            <small>{fmt(days[hover].date)}</small>
          </div>
        )}
      </div>
      <div className="a-chart__xaxis" aria-hidden="true">
        <span>{days[0] && fmt(days[0].date)}</span>
        <span>{days[14] && fmt(days[14].date)}</span>
        <span>Today</span>
      </div>
      <table className="sr-only">
        <caption>Enquiries per day, last 30 days</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th scope="row">{d.date}</th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
