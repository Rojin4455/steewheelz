import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCheck, ExternalLink, Inbox, MessageCircle, Trash2 } from 'lucide-react'
import { deleteEnquiries, listEnquiries, updateEnquiries } from '../../services/admin'
import { fmtDateTime, timeAgo, useConfirm, useDebounced, useLoad, useToast } from '../lib'
import { BulkBar, Card, EmptyState, ErrorBanner, PageHeader, Pagination, SearchInput, Segmented, TableSkeleton } from '../ui/Kit'

const PAGE_SIZE = 25
const STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' },
]
const KIND = { product: 'Product', general: 'General', custom: 'Custom build' }

export default function Enquiries() {
  const toast = useToast()
  const confirm = useConfirm()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const kind = params.get('kind') ?? ''
  const page = Number(params.get('page') ?? 1)
  const [q, setQ] = useState(params.get('q') ?? '')
  const term = useDebounced(q, 300)
  const [selected, setSelected] = useState(() => new Set())

  const setParam = (k, v) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    if (k !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  useEffect(() => {
    const next = new URLSearchParams(window.location.search)
    const cur = next.get('q') ?? ''
    if (cur === term) return
    if (term) next.set('q', term)
    else next.delete('q')
    next.delete('page')
    setParams(next, { replace: true })
  }, [term, setParams])

  const { data, loading, error, reload, setData } = useLoad(
    () => listEnquiries({ status, kind, q: params.get('q') ?? '', page, pageSize: PAGE_SIZE }),
    [status, kind, page, params.get('q')],
  )
  const rows = data?.data ?? []
  const total = data?.count ?? 0

  async function update(ids, values, message) {
    setData((d) => d && { ...d, data: d.data.map((e) => (ids.includes(e.id) ? { ...e, ...values } : e)) })
    try {
      await updateEnquiries(ids, values)
      if (message) toast(message)
    } catch (err) {
      toast(err.message, 'error')
      reload()
    }
  }

  async function remove(ids) {
    if (!(await confirm({ title: `Delete ${ids.length === 1 ? 'this enquiry' : `${ids.length} enquiries`}?`, body: 'This only removes the log entry — your WhatsApp chats are unaffected.', confirmLabel: 'Delete', danger: true }))) return
    try {
      await deleteEnquiries(ids)
      setSelected(new Set())
      toast('Deleted')
      reload()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const ids = [...selected]
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id))

  return (
    <>
      <PageHeader
        eyebrow="Customers"
        title="Enquiries"
        description="Every WhatsApp button tap on the website is logged here. Chat in WhatsApp, then track follow-ups with status and notes."
      />
      <ErrorBanner error={error} onRetry={reload} />
      <Card pad={false}>
        <div className="a-toolbar">
          <Segmented
            value={status}
            onChange={(v) => setParam('status', v)}
            options={[{ value: '', label: 'All' }, ...STATUSES.map((s) => ({ value: s.value, label: s.label }))]}
          />
          <div className="a-toolbar__right">
            <SearchInput value={q} onChange={setQ} placeholder="Search product, SKU, notes…" />
            <select value={kind} onChange={(e) => setParam('kind', e.target.value)} aria-label="Filter by type">
              <option value="">All types</option>
              {Object.entries(KIND).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && !data ? (
          <TableSkeleton cols={5} />
        ) : !rows.length ? (
          <EmptyState icon={Inbox} title={status || kind || q ? 'No enquiries match' : 'No enquiries yet'}>
            {status || kind || q ? 'Try a different filter.' : 'When visitors tap a WhatsApp button, it shows up here.'}
          </EmptyState>
        ) : (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th className="a-col-check">
                    <input
                      type="checkbox"
                      checked={allOnPage}
                      aria-label="Select all"
                      onChange={() => setSelected(allOnPage ? new Set() : new Set(rows.map((r) => r.id)))}
                    />
                  </th>
                  <th>When</th>
                  <th>Enquiry</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id} className={selected.has(e.id) ? 'is-selected' : ''}>
                    <td className="a-col-check">
                      <input
                        type="checkbox"
                        checked={selected.has(e.id)}
                        aria-label="Select"
                        onChange={() =>
                          setSelected((s) => {
                            const n = new Set(s)
                            if (n.has(e.id)) n.delete(e.id)
                            else n.add(e.id)
                            return n
                          })
                        }
                      />
                    </td>
                    <td className="a-nowrap" title={fmtDateTime(e.created_at)}>
                      {timeAgo(e.created_at)}
                      <small className="a-sub">{fmtDateTime(e.created_at)}</small>
                    </td>
                    <td>
                      <div className="a-enq">
                        <span className="a-enq__icon">
                          <MessageCircle size={15} />
                        </span>
                        <span>
                          {e.product_id ? (
                            <Link to={`/admin/products/${e.product_id}`} className="a-strong">
                              {e.product_name}
                            </Link>
                          ) : (
                            <strong>{e.product_name ?? (e.kind === 'custom' ? 'Custom build enquiry' : 'General enquiry')}</strong>
                          )}
                          <small className="a-sub">
                            {KIND[e.kind]}
                            {e.intent && ` · ${e.intent === 'buy' ? 'Wants to buy' : 'Has a question'}`}
                            {e.product_sku && ` · ${e.product_sku}`}
                          </small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <select
                        className={`a-status a-status--${e.status}`}
                        value={e.status}
                        onChange={(ev) => update([e.id], { status: ev.target.value }, 'Status updated')}
                        aria-label="Status"
                      >
                        {STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        className="a-inline"
                        defaultValue={e.notes ?? ''}
                        placeholder="Add a note…"
                        aria-label="Notes"
                        onBlur={(ev) => ev.target.value !== (e.notes ?? '') && update([e.id], { notes: ev.target.value || null }, 'Note saved')}
                        onKeyDown={(ev) => ev.key === 'Enter' && ev.currentTarget.blur()}
                      />
                    </td>
                    <td className="a-actions">
                      {e.page_url && (
                        <a className="a-icon-btn" href={e.page_url} target="_blank" rel="noopener noreferrer" title="Page they were on" aria-label="Open page">
                          <ExternalLink size={15} />
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="a-table-foot">
          <span />
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPage={(n) => setParam('page', n > 1 ? String(n) : '')} />
        </div>
      </Card>

      <BulkBar count={ids.length} onClear={() => setSelected(new Set())}>
        {STATUSES.map((s) => (
          <button key={s.value} className="a-btn a-btn--sm a-btn--ghost-light" onClick={() => update(ids, { status: s.value }, `Marked ${s.label.toLowerCase()}`)}>
            {s.value === 'closed' ? <CheckCheck size={15} /> : <span className={`a-dot a-dot--${s.value}`} />}
            {s.value === 'closed' ? 'Close' : `Mark ${s.label.toLowerCase()}`}
          </button>
        ))}
        <button className="a-btn a-btn--sm a-btn--danger" onClick={() => remove(ids)}>
          <Trash2 size={15} /> Delete
        </button>
      </BulkBar>
    </>
  )
}
