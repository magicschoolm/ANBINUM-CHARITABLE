import { FormEvent, useState } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import trustLogo from '../../assets/logo/anbinum_logo.jpeg'

export function AdminLogin({ onAuthenticated }: { onAuthenticated: () => void }) {
  const navigate = useNavigate()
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
      const response = await fetch('https://anbinumcharitable-api.anbinum-charity.workers.dev/api/admin/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const result = await response.json().catch(() => null) as { success?: boolean; message?: string } | null
      if (response.status === 401 || response.status === 403) throw new Error(result?.message ?? 'Invalid username or password.')
      if (!response.ok) throw new Error(result?.message ?? 'The server could not sign you in. Please try again.')
      if (result?.success !== true) throw new Error(result?.message ?? 'The server returned an unexpected login response.')
      setPassword('')
      onAuthenticated()
      navigate('/admin', { replace: true })
    } catch (issue) {
      setError(issue instanceof TypeError ? 'Could not connect to the login server. Check your internet connection and try again.' : issue instanceof Error ? issue.message : 'Unable to sign in. Please try again.')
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
      <p className="admin-login-note">Your login is securely checked by the Anbinum Trust server.</p>
    </section>
  </main>
}
