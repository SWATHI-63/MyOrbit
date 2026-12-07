import { useEffect, useState } from 'react'
import { ArrowRight, Check, Compass } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

const modeCopy = {
  signin: { title: 'Log in to MyOrbit', subtitle: 'Your saved progress is tied to your account and follows you across devices.', action: 'Log in' },
  signup: { title: 'Create your account', subtitle: 'Create an account to keep your progress private and in sync.', action: 'Create account' },
  forgot: { title: 'Reset your password', subtitle: 'We’ll send you a link to reset your password.', action: 'Send reset link' },
  reset: { title: 'Choose a new password', subtitle: 'Pick a new password for your account.', action: 'Update password' },
}

async function submitAuth({ mode, email, password, name, auth }) {
  switch (mode) {
    case 'signup': {
      const { error, data } = await auth.signUp(email, password, name)
      if (error) throw error
      return data.session ? '' : 'Check your email to confirm your account.'
    }
    case 'forgot': {
      const { error } = await auth.resetPassword(email)
      if (error) throw error
      return 'Password reset instructions are on their way.'
    }
    case 'reset': {
      const { error } = await auth.setPassword(password)
      if (error) throw error
      await auth.signOut()
      return 'Your password has been updated.'
    }
    default: {
      const { error } = await auth.signIn(email, password)
      if (error) throw error
      return ''
    }
  }
}

export default function AuthPage({ recovery = false, onContinueLocal }) {
  const auth = useAuth()
  const [mode, setMode] = useState(recovery ? 'reset' : 'signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (recovery) setMode('reset')
  }, [recovery])

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      setMessage(await submitAuth({ mode, email, password, name, auth }))
    } catch (error_) {
      setError(error_.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const copy = modeCopy[mode]
  return <main className="auth-screen">
    <div className="auth-left"><div className="auth-brand"><span className="brand-mark"><i /><b /></span><strong>MyOrbit</strong></div><div className="auth-story"><span className="eyebrow">A LITTLE MORE IN SYNC</span><h1>Your world,<br /><em>in motion.</em></h1><p>A calmer way to make progress on the things that matter to you.</p><div className="auth-orbit"><div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" /><div className="orbit-center"><Compass size={28} /></div><i className="orbit-dot dot-one" /><i className="orbit-dot dot-two" /><i className="orbit-dot dot-three" /></div><span className="auth-tagline">Your world. Your progress.</span></div></div>
    <div className="auth-right"><div className="auth-form-wrap"><span className="eyebrow">MYORBIT ACCOUNT</span><h2>{copy.title}</h2><p className="auth-subtitle">{copy.subtitle}</p>
      <form onSubmit={submit}>
        {mode === 'signup' && <label className="form-field"><span>Your name</span><input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" /></label>}
        {mode !== 'reset' && <label className="form-field"><span>Email address</span><input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>}
        {mode !== 'forgot' && <label className="form-field"><span>Password</span><input autoComplete={mode === 'signup' || mode === 'reset' ? 'new-password' : 'current-password'} type="password" required minLength="8" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>}
        {mode === 'signin' && auth.configured && <button className="text-button forgot-link" type="button" onClick={() => setMode('forgot')}>Forgot password?</button>}
        {error && <p className="form-error">{error}</p>}{message && <p className="form-success"><Check size={16} />{message}</p>}
        {!auth.configured && <div className="auth-config-notice"><strong>Account sign-in isn’t configured.</strong><span>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code> to enable account login and sync.</span></div>}
        <button type="submit" className="button-primary auth-submit" disabled={busy || !auth.configured}>{busy ? 'Please wait...' : copy.action}<ArrowRight size={17} /></button>
      </form>
      {onContinueLocal && <button className="button-secondary local-return" onClick={onContinueLocal}>Continue with this device</button>}
      {mode === 'signin' || mode === 'signup' ? <p className="auth-switch">{mode === 'signup' ? 'Already have an account?' : 'New to MyOrbit?'} <button className="text-button" onClick={() => { setError(''); setMessage(''); setMode(mode === 'signup' ? 'signin' : 'signup') }}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></p> : <button className="text-button back-signin" onClick={() => { setError(''); setMessage(''); setMode('signin') }}>Back to sign in</button>}
    </div></div>
  </main>
}