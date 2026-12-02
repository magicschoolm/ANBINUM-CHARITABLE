import { FormEvent, useState } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import trustLogo from '../../assets/logo/anbinum_logo.jpeg'

export function AdminLogin({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setError('')
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'Unable to sign in.')
      setPassword('')
      onAuthenticated()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Unable to sign in. Check the local admin server.')
    } finally {
      setSubmitting(false)
    }
  }

  return <main className="admin-login-shell">
    <section className="admin-login-panel" aria-labelledby="admin-login-title">
      <div className="admin-login-brand"><img src={trustLogo} alt="Anbinum Charitable Trust"/><span><strong>Anbinum Trust</strong><small>ADMIN PANEL</small></span></div>
      <div className="admin-login-icon"><ShieldCheck size={21}/></div>
      <p className="eyebrow"><span/> SECURE SIGN IN</p>
      <h1 id="admin-login-title">Welcome back</h1>
      <p className="admin-login-intro">Sign in to manage the trust website.</p>
      <form className="admin-login-form" onSubmit={handleSubmit}>
        <label htmlFor="admin-login-id">Login ID</label>
        <input id="admin-login-id" name="username" type="text" autoComplete="username" required value={username} onChange={event => setUsername(event.target.value)}/>
        <label htmlFor="admin-login-password">Password</label>
        <input id="admin-login-password" name="password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)}/>
        {error && <p className="admin-login-error" role="alert">{error}</p>}
        <button className="admin-login-submit" type="submit" disabled={submitting}><KeyRound size={15}/>{submitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="admin-login-note">Local admin sign-in. Credentials are read by the development server.</p>
    </section>
  </main>
}
