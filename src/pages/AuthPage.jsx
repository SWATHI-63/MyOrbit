import { useState } from 'react'
import { ArrowRight, Compass } from 'lucide-react'

const modeCopy = {
  signin: { title: 'Log in to MyOrbit', subtitle: 'Welcome back. Pick up where you left off.', action: 'Log in' },
  signup: { title: 'Create your account', subtitle: 'Set up your personal workspace.', action: 'Create account' },
  forgot: { title: 'Reset your password', subtitle: 'Enter your email to continue.', action: 'Continue' },
}

export default function AuthPage({ onContinueLocal }) {
  const [mode, setMode] = useState('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')

  const submit = (event) => {
    event.preventDefault()
    setNotice('This frontend-only form does not authenticate or create an account. Your credentials are not sent or saved.')
  }

  const copy = modeCopy[mode]
  return <main className="auth-screen">
    <div className="auth-left"><div className="auth-brand"><span className="brand-mark"><i /><b /></span><strong>MyOrbit</strong></div><div className="auth-story"><span className="eyebrow">A LITTLE MORE IN SYNC</span><h1>Your world,<br /><em>in motion.</em></h1><p>A calmer way to make progress on the things that matter to you.</p><div className="auth-orbit"><div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" /><div className="orbit-center"><Compass size={28} /></div><i className="orbit-dot dot-one" /><i className="orbit-dot dot-two" /><i className="orbit-dot dot-three" /></div><span className="auth-tagline">Your world. Your progress.</span></div></div>
    <div className="auth-right"><div className="auth-form-wrap"><span className="eyebrow">MYORBIT ACCOUNT</span><h2>{copy.title}</h2><p className="auth-subtitle">{copy.subtitle}</p>
      <form onSubmit={submit}>
        {mode === 'signup' && <label className="form-field"><span>Your name</span><input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" /></label>}
        <label className="form-field"><span>Email address</span><input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
        {mode !== 'forgot' && <label className="form-field"><span>Password</span><input autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} type="password" required minLength="8" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>}
        {mode === 'signin' && <button className="text-button forgot-link" type="button" onClick={() => { setNotice(''); setMode('forgot') }}>Forgot password?</button>}
        {notice && <output className="auth-config-notice">{notice}</output>}
        <button type="submit" className="button-primary auth-submit">{copy.action}<ArrowRight size={17} /></button>
      </form>
      {onContinueLocal && <button className="button-secondary local-return" onClick={onContinueLocal}>Continue with this device</button>}
      {mode === 'signin' || mode === 'signup' ? <p className="auth-switch">{mode === 'signup' ? 'Already have an account?' : 'New to MyOrbit?'} <button className="text-button" onClick={() => { setNotice(''); setMode(mode === 'signup' ? 'signin' : 'signup') }}>{mode === 'signup' ? 'Log in' : 'Create an account'}</button></p> : <button className="text-button back-signin" onClick={() => { setNotice(''); setMode('signin') }}>Back to log in</button>}
    </div></div>
  </main>
}