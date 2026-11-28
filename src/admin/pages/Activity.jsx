import { useSearchParams } from 'react-router-dom'
import { History } from 'lucide-react'
import { listActivity } from '../../services/admin'
import { CONTENT } from '../../content/schema'
import { fmtDateTime, timeAgo, useLoad } from '../lib'
import { Card, EmptyState, ErrorBanner, PageHeader, Pagination, TableSkeleton } from '../ui/Kit'

const PAGE_SIZE = 30
const ENTITY = { products: 'Product', categories: 'Category', product_images: 'Photo', faqs: 'FAQ', site_content: 'Page content' }

export default function Activity() {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page') ?? 1)
  const { data, loading, error, reload } = useLoad(() => listActivity({ page, pageSize: PAGE_SIZE }), [page])
  const rows = data?.data ?? []

  const label = (a) => (a.entity === 'site_content' ? CONTENT[a.label]?.label ?? a.label : a.label)

  return (
    <>
      <PageHeader eyebrow="Settings" title="Activity log" description="A record of every change made in the admin." />
      <ErrorBanner error={error} onRetry={reload} />
      <Card pad={false}>
        {loading && !data ? (
          <TableSkeleton cols={4} />
        ) : !rows.length ? (
          <EmptyState icon={History} title="Nothing yet">Changes to products, categories, FAQs and page content will appear here.</EmptyState>
        ) : (
          <ul className="a-log">
            {rows.map((a) => (
              <li key={a.id}>
                <span className={`a-dot a-dot--${a.action}`} />
                <span className="a-log__text">
                  <strong>{label(a) ?? '—'}</strong>
                  <small>
                    {ENTITY[a.entity] ?? a.entity} {a.action}
                  </small>
                </span>
                <time title={fmtDateTime(a.created_at)}>{timeAgo(a.created_at)}</time>
              </li>
            ))}
          </ul>
        )}
        <div className="a-table-foot">
          <span />
          <Pagination page={page} pageSize={PAGE_SIZE} total={data?.count ?? 0} onPage={(n) => setParams(n > 1 ? { page: String(n) } : {}, { replace: true })} />
        </div>
      </Card>
    </>
  )
}
