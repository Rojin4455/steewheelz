import { useEffect, useMemo, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { ExternalLink, RotateCcw, Save } from 'lucide-react'
import { CONTENT, CONTENT_GROUPS, mergeContent } from '../../content/schema'
import { ICONS } from '../../content/icons'
import Icon from '../../components/Icon'
import { getContentRows, listProducts, saveContent } from '../../services/admin'
import { timeAgo, useConfirm, useLoad, useToast, useUnsavedGuard } from '../lib'
import { Card, ErrorBanner, Field, PageHeader, Skeleton, Spinner, UnsavedDialog } from '../ui/Kit'
import ListEditor from '../ui/ListEditor'

const PREVIEW_URL = {
  settings: '/',
  seo: '/',
  home_hero: '/',
  home_craft: '/',
  home_sections: '/',
  home_story: '/',
  home_spotlight: '/',
  home_promises: '/',
  about_page: '/about',
  custom_page: '/custom',
  product_page: '/shop',
  commission: '/custom',
  footer: '/',
}

const SETTINGS_KEYS = ['settings', 'seo']

export default function Content() {
  const { key } = useParams()
  const rows = useLoad(getContentRows)
  const section = CONTENT[key]
  const isSettings = SETTINGS_KEYS.includes(key)

  if (!section) return <ErrorBanner error={new Error(`Unknown section “${key}”.`)} />

  const savedRow = rows.data?.find((r) => r.key === key)

  return (
    <>
      <PageHeader
        eyebrow={isSettings ? 'Settings' : 'Website content'}
        title={isSettings ? section.label : 'Pages & sections'}
        description={
          isSettings
            ? section.description
            : 'Edit the text on every page. Changes go live on the website as soon as you save.'
        }
      />
      <ErrorBanner error={rows.error} onRetry={rows.reload} />
      <div className={isSettings ? '' : 'a-content-layout'}>
        {!isSettings && (
          <nav className="a-subnav" aria-label="Sections">
            {CONTENT_GROUPS.filter((g) => g.id !== 'site').map((g) => (
              <div key={g.id}>
                <span>{g.label}</span>
                {Object.entries(CONTENT)
                  .filter(([, s]) => s.group === g.id)
                  .map(([k, s]) => (
                    <NavLink key={k} to={`/admin/content/${k}`}>
                      {s.label}
                    </NavLink>
                  ))}
              </div>
            ))}
          </nav>
        )}
        <div>
          {rows.loading ? (
            <Card>
              <Skeleton h={22} w="30%" />
              <Skeleton h={120} style={{ marginTop: 16 }} />
              <Skeleton h={120} style={{ marginTop: 16 }} />
            </Card>
          ) : (
            <SectionEditor
              key={key}
              sectionKey={key}
              section={section}
              saved={savedRow}
              showHeading={!isSettings}
              onSaved={(row) => rows.setData((d) => [...(d ?? []).filter((r) => r.key !== key), row])}
            />
          )}
        </div>
      </div>
    </>
  )
}

function SectionEditor({ sectionKey, section, saved, onSaved, showHeading }) {
  const toast = useToast()
  const confirm = useConfirm()
  const initial = useMemo(() => mergeContent(sectionKey, saved?.data), [sectionKey, saved])
  const [form, setForm] = useState(initial)
  const [baseline, setBaseline] = useState(initial)
  const [saving, setSaving] = useState(false)
  const dirty = JSON.stringify(form) !== JSON.stringify(baseline)
  const blocker = useUnsavedGuard(dirty && !saving)
  const isDefault = JSON.stringify(form) === JSON.stringify(section.defaults)

  const errors = validateSection(section, form)

  async function save() {
    if (Object.keys(errors).length) {
      toast('Fix the highlighted fields before saving', 'error')
      return
    }
    setSaving(true)
    try {
      const row = await saveContent(sectionKey, form)
      setBaseline(form)
      onSaved(row)
      toast(`${section.label} saved — live on the website`)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function reset() {
    if (!(await confirm({ title: 'Restore the original text?', body: 'Every field in this section goes back to its default. You can still review before saving.', confirmLabel: 'Restore defaults' }))) return
    setForm(section.defaults)
  }

  // ⌘S saves
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        document.getElementById('content-save')?.click()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <Card
        title={showHeading ? section.label : undefined}
        description={showHeading ? section.description : undefined}
        actions={
          <div className="a-row">
            <a className="a-btn a-btn--ghost a-btn--sm" href={PREVIEW_URL[sectionKey] ?? '/'} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={14} /> Preview
            </a>
            <button className="a-btn a-btn--ghost a-btn--sm" onClick={reset} disabled={isDefault}>
              <RotateCcw size={14} /> Defaults
            </button>
          </div>
        }
      >
        <div className="a-form-grid">
          {Object.entries(section.fields).map(([name, def]) => (
            <FieldInput key={name} def={def} value={form[name]} error={errors[name]} onChange={(v) => setForm((f) => ({ ...f, [name]: v }))} />
          ))}
        </div>
        <p className="a-muted a-small a-meta-line">
          {saved ? `Last saved ${timeAgo(saved.updated_at)}` : 'Showing the original text — not edited yet.'}
        </p>
      </Card>

      <div className={`a-savebar ${dirty ? 'is-visible' : ''}`}>
        <span>Unsaved changes to {section.label}</span>
        <button className="a-btn a-btn--ghost-light" onClick={() => setForm(baseline)} disabled={saving}>
          Discard
        </button>
        <button id="content-save" className="a-btn a-btn--primary" onClick={save} disabled={saving || !dirty}>
          {saving ? <Spinner /> : <Save size={16} />} Save & publish
        </button>
      </div>
      <UnsavedDialog blocker={blocker} />
    </>
  )
}

function validateSection(section, form) {
  const e = {}
  for (const [name, def] of Object.entries(section.fields)) {
    const v = form[name]
    if (typeof v === 'string') {
      if (def.max && v.length > def.max) e[name] = `Keep it under ${def.max} characters`
      if (def.type === 'url' && v && !/^https?:\/\/\S+\.\S+/.test(v)) e[name] = 'Enter a full link starting with https://'
      if (def.type === 'email' && v && !/^\S+@\S+\.\S+$/.test(v)) e[name] = 'Enter a valid email address'
      if (def.type === 'tel' && v && !/^\d{10,15}$/.test(v.replace(/\D/g, ''))) e[name] = 'Use 10–15 digits including the country code, e.g. 919876543210'
      if (!def.optional && def.type !== 'product' && !v.trim()) e[name] = 'This can’t be empty'
    }
  }
  return e
}

function FieldInput({ def, value, onChange, error }) {
  const wide = ['textarea', 'list', 'strings'].includes(def.type) || def.wide
  const common = { label: def.label, hint: def.hint, error, wide }

  switch (def.type) {
    case 'textarea':
      return (
        <Field {...common} count={def.max ? value.length : undefined} max={def.max}>
          <textarea rows={def.rows ?? 3} value={value} onChange={(e) => onChange(e.target.value)} />
        </Field>
      )
    case 'product':
      return (
        <Field {...common}>
          <ProductSelect value={value} onChange={onChange} />
        </Field>
      )
    case 'strings':
      return (
        <Field {...common}>
          <ListEditor
            items={value}
            onChange={onChange}
            newItem={() => ''}
            addLabel="Add paragraph"
            min={1}
            inline
            render={(item, update) => <textarea rows={def.rows ?? 3} value={item} onChange={(e) => update(e.target.value)} />}
          />
        </Field>
      )
    case 'list':
      return (
        <Field {...common}>
          <ListEditor
            items={value}
            onChange={onChange}
            max={def.max}
            min={1}
            addLabel={`Add ${def.label.toLowerCase().replace(/s$/, '')}`}
            newItem={() => Object.fromEntries(Object.entries(def.of).map(([k, d]) => [k, d.type === 'icon' ? 'Sparkles' : '']))}
            render={(item, update) => (
              <div className="a-subfields">
                {Object.entries(def.of).map(([k, d]) =>
                  d.type === 'icon' ? (
                    <IconSelect key={k} value={item[k]} onChange={(v) => update({ ...item, [k]: v })} />
                  ) : d.type === 'textarea' ? (
                    <textarea key={k} rows={d.rows ?? 2} value={item[k] ?? ''} placeholder={d.label} aria-label={d.label} onChange={(e) => update({ ...item, [k]: e.target.value })} />
                  ) : (
                    <input key={k} value={item[k] ?? ''} placeholder={d.label} aria-label={d.label} onChange={(e) => update({ ...item, [k]: e.target.value })} />
                  ),
                )}
              </div>
            )}
          />
        </Field>
      )
    default:
      return (
        <Field {...common} count={def.max ? value.length : undefined} max={def.max}>
          <input
            type={def.type === 'url' ? 'url' : def.type === 'email' ? 'email' : def.type === 'tel' ? 'tel' : 'text'}
            inputMode={def.type === 'tel' ? 'numeric' : undefined}
            value={value}
            onChange={(e) => onChange(def.type === 'tel' ? e.target.value.replace(/[^\d]/g, '') : e.target.value)}
          />
        </Field>
      )
  }
}

function IconSelect({ value, onChange }) {
  return (
    <label className="a-icon-select" title="Icon">
      <span>
        <Icon name={value} size={18} />
      </span>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Icon">
        {Object.keys(ICONS).map((n) => (
          <option key={n} value={n}>
            {n.replace(/([a-z])([A-Z])/g, '$1 $2')}
          </option>
        ))}
      </select>
    </label>
  )
}

function ProductSelect({ value, onChange }) {
  const { data } = useLoad(listProducts)
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Automatic (first “Limited” product)</option>
      {(data ?? [])
        .filter((p) => p.is_active)
        .map((p) => (
          <option key={p.id} value={p.slug}>
            {p.name}
          </option>
        ))}
    </select>
  )
}
