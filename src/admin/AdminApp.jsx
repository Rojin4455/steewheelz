import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { isSupabaseEnabled } from '../services/supabaseClient'
import { getSession, isAdmin, onAuthChange, signOut } from '../services/admin'
import { Emblem } from '../components/Logo'
import FeedbackProvider from './ui/Feedback'
import { Spinner } from './ui/Kit'
import Shell from './Shell'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import ProductEdit from './pages/ProductEdit'
import Categories from './pages/Categories'
import Faqs from './pages/Faqs'
import Content from './pages/Content'
import Enquiries from './pages/Enquiries'
import Activity from './pages/Activity'
import Account from './pages/Account'
import './admin.css'

function Notice({ title, children }) {
  return (
    <div className="a-auth">
      <div className="a-auth__card">
        <Emblem size={84} />
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  )
}

export default function AdminApp() {
  const [session, setSession] = useState(undefined) // undefined = loading
  const [admin, setAdmin] = useState(null)
  const { hash } = useLocation()
  const recovering = hash.includes('type=recovery')

  useEffect(() => {
    if (!isSupabaseEnabled) return
    getSession().then(setSession).catch(() => setSession(null))
    return onAuthChange(setSession)
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    let alive = true
    isAdmin(userId)
      .then((ok) => alive && setAdmin(ok))
      .catch(() => alive && setAdmin(false))
    return () => {
      alive = false
    }
  }, [userId])

  useEffect(() => {
    const prev = document.title
    document.title = 'Admin · Steewheelz'
    document.documentElement.classList.add('is-admin')
    return () => {
      document.title = prev
      document.documentElement.classList.remove('is-admin')
    }
  }, [])

  if (!isSupabaseEnabled) {
    return (
      <Notice title="Supabase not configured">
        <p>
          Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env</code>, then restart the
          dev server.
        </p>
      </Notice>
    )
  }

  if (session === undefined || (session && admin === null)) {
    return (
      <div className="a-auth">
        <Spinner size={26} />
      </div>
    )
  }

  if (!session) return <Login />

  if (!admin) {
    return (
      <Notice title="No admin access">
        <p>
          You’re signed in as <strong>{session.user.email}</strong>, but this account isn’t an admin. Ask the site owner to
          add it, or run:
        </p>
        <pre>insert into public.admins (user_id) values (&apos;{session.user.id}&apos;);</pre>
        <button className="a-btn a-btn--ghost" onClick={() => signOut()}>
          Sign out
        </button>
      </Notice>
    )
  }

  return (
    <FeedbackProvider>
      <Shell user={session.user}>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="products/new" element={<ProductEdit key="new" />} />
          <Route path="products/:id" element={<ProductEdit />} />
          <Route path="categories" element={<Categories />} />
          <Route path="faqs" element={<Faqs />} />
          <Route path="content" element={<Navigate to="/admin/content/home_hero" replace />} />
          <Route path="content/:key" element={<Content />} />
          <Route path="enquiries" element={<Enquiries />} />
          <Route path="activity" element={<Activity />} />
          <Route path="account" element={<Account recovering={recovering} />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
        {recovering && <Navigate to="/admin/account" replace />}
      </Shell>
    </FeedbackProvider>
  )
}
