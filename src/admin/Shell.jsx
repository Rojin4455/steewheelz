import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Boxes,
  ExternalLink,
  FileText,
  FolderTree,
  HelpCircle,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings2,
  Share2,
  UserRound,
  X,
} from 'lucide-react'
import { Emblem } from '../components/Logo'
import { globalSearch, listEnquiries, signOut } from '../services/admin'
import { useDebounced } from './lib'
import { Spinner } from './ui/Kit'
import Modal from './ui/Modal'

const NAV = [
  { group: null, items: [{ to: '/admin', end: true, icon: LayoutDashboard, label: 'Dashboard' }] },
  {
    group: 'Catalogue',
    items: [
      { to: '/admin/products', icon: Boxes, label: 'Products' },
      { to: '/admin/categories', icon: FolderTree, label: 'Categories' },
    ],
  },
  {
    group: 'Website',
    items: [
      { to: '/admin/content/home_hero', match: /^\/admin\/content\/(?!settings|seo)/, icon: FileText, label: 'Pages & sections' },
      { to: '/admin/faqs', icon: HelpCircle, label: 'FAQs' },
    ],
  },
  { group: 'Customers', items: [{ to: '/admin/enquiries', icon: Inbox, label: 'Enquiries', badge: 'enquiries' }] },
  {
    group: 'Settings',
    items: [
      { to: '/admin/content/settings', icon: Share2, label: 'Contact & social' },
      { to: '/admin/content/seo', icon: Settings2, label: 'SEO' },
      { to: '/admin/activity', icon: History, label: 'Activity log' },
      { to: '/admin/account', icon: UserRound, label: 'Account' },
    ],
  },
]

export default function Shell({ user, children }) {
  const [open, setOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [newCount, setNewCount] = useState(0)
  const { pathname } = useLocation()

  // close mobile nav on navigation
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }

  // unread enquiries badge (refreshes on navigation)
  useEffect(() => {
    listEnquiries({ status: 'new', pageSize: 1 })
      .then((r) => setNewCount(r.count ?? 0))
      .catch(() => {})
  }, [pathname])

  // ⌘K / Ctrl+K opens search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const initials = (user.email ?? '?').slice(0, 1).toUpperCase()

  return (
    <div className={`a-shell ${open ? 'is-nav-open' : ''}`}>
      <aside className="a-side">
        <Link to="/admin" className="a-side__brand">
          <Emblem size={42} small />
          <span>
            Steewheelz
            <small>Admin</small>
          </span>
        </Link>
        <nav className="a-side__nav">
          {NAV.map((g, i) => (
            <div key={i} className="a-side__group">
              {g.group && <span className="a-side__label">{g.group}</span>}
              {g.items.map((it) => (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.end}
                  className={({ isActive }) => ((it.match ? it.match.test(pathname) : isActive) ? 'active' : '')}
                >
                  <it.icon size={18} />
                  <span>{it.label}</span>
                  {it.badge === 'enquiries' && newCount > 0 && <b className="a-side__badge">{newCount}</b>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <a className="a-side__site" href="/" target="_blank" rel="noopener noreferrer">
          <ExternalLink size={16} /> View website
        </a>
      </aside>
      <button className="a-scrim" aria-label="Close menu" onClick={() => setOpen(false)} tabIndex={-1} />

      <div className="a-main">
        <header className="a-top">
          <button className="a-icon-btn a-top__menu" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <button className="a-top__search" onClick={() => setSearchOpen(true)}>
            <Search size={16} />
            <span>Search products, categories, FAQs…</span>
            <kbd>⌘K</kbd>
          </button>
          <UserMenu email={user.email} initials={initials} />
        </header>
        <main className="a-content">{children}</main>
      </div>

      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} size="search" label="Search">
        {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
      </Modal>
    </div>
  )
}

function UserMenu({ email, initials }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])
  return (
    <div className="a-user" ref={ref}>
      <button className="a-user__btn" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
        <span className="a-avatar">{initials}</span>
        <span className="a-user__email">{email}</span>
      </button>
      {open && (
        <div className="a-menu" role="menu">
          <div className="a-menu__head">
            <small>Signed in as</small>
            <strong>{email}</strong>
          </div>
          <Link to="/admin/account" role="menuitem" onClick={() => setOpen(false)}>
            <UserRound size={16} /> Account
          </Link>
          <a href="/" target="_blank" rel="noopener noreferrer" role="menuitem">
            <ExternalLink size={16} /> View website
          </a>
          <button role="menuitem" onClick={() => signOut()}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

const QUICK = [
  { title: 'Add a product', to: '/admin/products/new', type: 'Action' },
  { title: 'Edit home page hero', to: '/admin/content/home_hero', type: 'Page' },
  { title: 'Contact & social links', to: '/admin/content/settings', type: 'Settings' },
  { title: 'View new enquiries', to: '/admin/enquiries?status=new', type: 'Page' },
]

function SearchPalette({ onClose }) {
  const [q, setQ] = useState('')
  const term = useDebounced(q, 220)
  const [state, setState] = useState({ results: [], loading: false, error: null, term: '' })
  const [active, setActive] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    if (term.trim().length < 2) return
    let alive = true
    globalSearch(term)
      .then((results) => alive && setState({ results, loading: false, error: null, term }))
      .catch((error) => alive && setState({ results: [], loading: false, error, term }))
    return () => {
      alive = false
    }
  }, [term])

  const searching = q.trim().length >= 2
  const loading = searching && state.term !== term.trim() && state.term !== term
  const results = searching ? state.results : QUICK

  const go = (r) => {
    onClose()
    navigate(r.to)
  }

  return (
    <div className="a-palette">
      <div className="a-palette__input">
        <Search size={18} />
        <input
          autoFocus
          value={q}
          placeholder="Search products, SKUs, categories, FAQs, enquiries…"
          onChange={(e) => {
            setQ(e.target.value)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((a) => Math.min(a + 1, results.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(a - 1, 0))
            } else if (e.key === 'Enter' && results[active]) go(results[active])
          }}
        />
        {loading && <Spinner />}
        <kbd>Esc</kbd>
      </div>
      <div className="a-palette__list" role="listbox">
        {!searching && <span className="a-palette__label">Quick actions</span>}
        {searching && !loading && !results.length && <p className="a-palette__empty">No matches for “{q}”.</p>}
        {state.error && searching && <p className="a-palette__empty">{state.error.message}</p>}
        {results.map((r, i) => (
          <button
            key={`${r.type}-${r.id ?? r.to}`}
            role="option"
            aria-selected={i === active}
            className={i === active ? 'is-active' : ''}
            onMouseEnter={() => setActive(i)}
            onClick={() => go(r)}
          >
            <span className="a-palette__type">{r.type}</span>
            <span className="a-palette__title">
              {r.title}
              {r.sub && <small>{r.sub}</small>}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
