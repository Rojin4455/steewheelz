import { useState } from 'react'
import { Emblem } from '../../components/Logo'
import { sendPasswordReset, signIn } from '../../services/admin'
import { Spinner } from '../ui/Kit'

export default function Login() {
  const [mode, setMode] = useState('signin') // signin | reset | sent
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (mode === 'reset') {
        await sendPasswordReset(email.trim())
        setMode('sent')
      } else {
        await signIn(email.trim(), password)
      }
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="a-auth">
      <form className="a-auth__card" onSubmit={onSubmit} noValidate={false}>
        <Emblem size={88} />
        <h1>{mode === 'signin' ? 'Welcome back' : 'Reset password'}</h1>
        <p>
          {mode === 'signin' && 'Sign in to manage the Steewheelz website.'}
          {mode === 'reset' && 'Enter your email and we’ll send you a link to set a new password.'}
          {mode === 'sent' && `If ${email} has an account, a reset link is on its way. Check your inbox.`}
        </p>

        {mode !== 'sent' && (
          <>
            <label className="a-field">
              <span className="a-field__label">Email</span>
              <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </label>
            {mode === 'signin' && (
              <label className="a-field">
                <span className="a-field__label">
                  Password
                  <button type="button" className="a-link" onClick={() => (setMode('reset'), setError(''))}>
                    Forgot?
                  </button>
                </span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>
            )}
            {error && (
              <div className="a-banner a-banner--error" role="alert">
                {error}
              </div>
            )}
            <button className="a-btn a-btn--primary a-btn--block a-btn--lg" disabled={busy}>
              {busy && <Spinner />}
              {mode === 'signin' ? 'Sign in' : 'Send reset link'}
            </button>
          </>
        )}
        {mode !== 'signin' && (
          <button type="button" className="a-link" onClick={() => (setMode('signin'), setError(''))}>
            ← Back to sign in
          </button>
        )}
      </form>
    </div>
  )
}
