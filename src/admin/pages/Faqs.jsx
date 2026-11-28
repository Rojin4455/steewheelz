import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ExternalLink, GripVertical, HelpCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import { deleteFaq, listFaqs, reorder, saveFaq } from '../../services/admin'
import { useConfirm, useDragSort, useLoad, useToast } from '../lib'
import { Card, EmptyState, ErrorBanner, Field, PageHeader, Spinner, Switch, TableSkeleton, Toggle } from '../ui/Kit'
import { Drawer } from '../ui/Modal'

export default function Faqs() {
  const toast = useToast()
  const confirm = useConfirm()
  const [params, setParams] = useSearchParams()
  const { data, loading, error, reload, setData } = useLoad(listFaqs)
  const list = data ?? []
  const editId = params.get('edit')
  const editing = editId === 'new' ? { question: '', answer: '', is_published: true } : list.find((f) => f.id === editId)
  const open = (id) => setParams(id ? { edit: id } : {}, { replace: true })

  const drag = useDragSort(list, async (next) => {
    const prev = data
    setData(next)
    try {
      await reorder('faqs', next.map((f) => f.id))
      toast('FAQ order saved')
    } catch (err) {
      setData(prev)
      toast(err.message, 'error')
    }
  })

  async function toggle(f) {
    setData((d) => d.map((x) => (x.id === f.id ? { ...x, is_published: !f.is_published } : x)))
    try {
      await saveFaq({ is_published: !f.is_published }, f.id)
      toast(f.is_published ? 'FAQ hidden' : 'FAQ published')
    } catch (err) {
      reload()
      toast(err.message, 'error')
    }
  }

  async function remove(f) {
    if (!(await confirm({ title: 'Delete this question?', body: `“${f.question}”`, confirmLabel: 'Delete', danger: true }))) return
    try {
      await deleteFaq(f.id)
      toast('FAQ deleted')
      reload()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title="FAQs"
        description="Questions on the Custom builds page. Drag to reorder; hidden questions stay saved but aren’t shown."
        actions={
          <>
            <a className="a-btn a-btn--ghost" href="/custom#faq" target="_blank" rel="noopener noreferrer">
              <ExternalLink size={16} /> View page
            </a>
            <button className="a-btn a-btn--primary" onClick={() => open('new')}>
              <Plus size={16} /> Add question
            </button>
          </>
        }
      />
      <ErrorBanner error={error} onRetry={reload} />
      <Card pad={false}>
        {loading ? (
          <TableSkeleton cols={3} rows={5} />
        ) : !list.length ? (
          <EmptyState icon={HelpCircle} title="No questions yet" action={<button className="a-btn a-btn--primary" onClick={() => open('new')}><Plus size={16} /> Add question</button>}>
            The FAQ section is hidden on the website until you add one.
          </EmptyState>
        ) : (
          <ul className="a-faqs">
            {list.map((f, i) => (
              <li key={f.id} className={`${drag.cls(i)} ${f.is_published ? '' : 'is-muted'}`} {...drag.props(f, i)}>
                <span className="a-list__grip" title="Drag to reorder">
                  <GripVertical size={16} />
                </span>
                <button className="a-faqs__text" onClick={() => open(f.id)}>
                  <strong>{f.question}</strong>
                  <small>{f.answer}</small>
                </button>
                <Toggle checked={f.is_published} onChange={() => toggle(f)} label={f.is_published ? 'Published — click to hide' : 'Hidden — click to publish'} />
                <button className="a-icon-btn" onClick={() => open(f.id)} aria-label="Edit">
                  <Pencil size={15} />
                </button>
                <button className="a-icon-btn a-icon-btn--danger" onClick={() => remove(f)} aria-label="Delete">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {editing && (
        <FaqDrawer
          key={editId}
          faq={editing}
          isNew={editId === 'new'}
          onClose={() => open(null)}
          onSaved={() => {
            reload()
            open(null)
          }}
        />
      )}
    </>
  )
}

function FaqDrawer({ faq, isNew, onClose, onSaved }) {
  const toast = useToast()
  const confirm = useConfirm()
  const [form, setForm] = useState({ question: faq.question, answer: faq.answer, is_published: faq.is_published })
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const dirty = form.question !== faq.question || form.answer !== faq.answer || form.is_published !== faq.is_published

  async function close() {
    if (dirty && !(await confirm({ title: 'Discard changes?', confirmLabel: 'Discard', danger: true }))) return
    onClose()
  }

  async function save() {
    setSubmitted(true)
    if (!form.question.trim() || !form.answer.trim()) return
    setSaving(true)
    try {
      await saveFaq({ question: form.question.trim(), answer: form.answer.trim(), is_published: form.is_published }, isNew ? undefined : faq.id)
      toast(isNew ? 'Question added' : 'Question saved')
      onSaved()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      open
      onClose={close}
      title={isNew ? 'New question' : 'Edit question'}
      footer={
        <>
          <button className="a-btn a-btn--ghost" onClick={close}>
            Cancel
          </button>
          <button className="a-btn a-btn--primary" onClick={save} disabled={saving}>
            {saving && <Spinner />} {isNew ? 'Add question' : 'Save changes'}
          </button>
        </>
      }
    >
      <div className="a-form-grid a-form-grid--one">
        <Field label="Question" required error={submitted && !form.question.trim() && 'Required'}>
          <input value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} autoFocus />
        </Field>
        <Field label="Answer" required error={submitted && !form.answer.trim() && 'Required'} count={form.answer.length} max={600}>
          <textarea rows={6} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} />
        </Field>
        <Switch checked={form.is_published} onChange={(v) => setForm({ ...form, is_published: v })} label="Published" description="Show this question on the website" />
      </div>
    </Drawer>
  )
}
