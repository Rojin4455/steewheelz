import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { updatePassword } from '../../services/admin'
import { useToast } from '../lib'
import { Card, Field, PageHeader, Spinner } from '../ui/Kit'

export default function Account({ recovering }) {
  const toast = useToast()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)

  const tooShort = pw.length > 0 && pw.length < 8
  const mismatch = pw2.length > 0 && pw !== pw2

  async function onSubmit(e) {
    e.preventDefault()
    setTouched(true)
    if (pw.length < 8 || pw !== pw2) return
    setBusy(true)
    try {
      await updatePassword(pw)
      toast('Password updated')
      setPw('')
      setPw2('')
      setTouched(false)
      if (recovering) window.history.replaceState(null, '', '/admin/account')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Account" description="Manage your admin login." />
      {recovering && <div className="a-banner a-banner--info">You followed a password-reset link — choose a new password below.</div>}
      <Card title="Change password" description="Use at least 8 characters. You’ll stay signed in on this device.">
        <form className="a-form-grid a-form-grid--narrow" onSubmit={onSubmit}>
          <Field label="New password" error={(touched || tooShort) && pw.length < 8 ? 'At least 8 characters' : null} wide>
            <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </Field>
          <Field label="Confirm new password" error={(touched || mismatch) && pw !== pw2 ? 'Passwords don’t match' : null} wide>
            <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </Field>
          <div className="a-field--wide">
            <button className="a-btn a-btn--primary" disabled={busy || !pw}>
              {busy ? <Spinner /> : <KeyRound size={16} />} Update password
            </button>
          </div>
        </form>
      </Card>
    </>
  )
}
