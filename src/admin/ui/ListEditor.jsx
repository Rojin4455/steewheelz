import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react'
import { useDragSort } from '../lib'

/**
 * Generic ordered-list editor: drag (or arrow-key buttons) to reorder,
 * add/remove rows, optional max length.
 *
 *   <ListEditor items={x} onChange={setX} newItem={() => ({...})}
 *     render={(item, set, i) => <input value={item.a} onChange={e => set({ ...item, a: e.target.value })} />} />
 */
export default function ListEditor({ items, onChange, render, newItem, max, min = 0, addLabel = 'Add item', inline }) {
  const drag = useDragSort(items, onChange)
  const update = (i) => (value) => onChange(items.map((it, j) => (j === i ? value : it)))

  return (
    <div className={`a-list ${inline ? 'a-list--inline' : ''}`}>
      {items.map((item, i) => (
        <div key={i} className={`a-list__row ${drag.cls(i)}`} {...drag.props(item, i)}>
          <span className="a-list__grip" title="Drag to reorder">
            <GripVertical size={16} />
          </span>
          <div className="a-list__body">{render(item, update(i), i)}</div>
          <div className="a-list__tools">
            <button type="button" className="a-icon-btn" disabled={i === 0} onClick={() => drag.move(i, -1)} aria-label="Move up">
              <ArrowUp size={14} />
            </button>
            <button type="button" className="a-icon-btn" disabled={i === items.length - 1} onClick={() => drag.move(i, 1)} aria-label="Move down">
              <ArrowDown size={14} />
            </button>
            <button
              type="button"
              className="a-icon-btn a-icon-btn--danger"
              disabled={items.length <= min}
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              aria-label="Remove"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ))}
      {(!max || items.length < max) && (
        <button type="button" className="a-btn a-btn--ghost a-btn--sm a-list__add" onClick={() => onChange([...items, newItem()])}>
          <Plus size={15} /> {addLabel}
        </button>
      )}
      {max && items.length >= max && <small className="a-muted">Maximum of {max} — the layout is designed for this many.</small>}
    </div>
  )
}
