import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, FileCheck2, FileText, HeartPulse, Menu, ShieldCheck, Sparkles, Stethoscope, X, Activity } from 'lucide-react'
import type { User } from '../../types'
import { api, tokenStore } from '../../services/api'
import { Button, Field, Notice } from '../../components/ui'

export function LandingPage({ user }: { user: User | null }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const startPath = user ? `/${user.role}/dashboard` : '/register'
  return <div className="landing">
    <header className="landing-nav"><Link className="brand" to="/"><span className="brand-mark"><HeartPulse size={19} /></span><span>carefolio<span className="brand-period">.</span></span></Link><button className="landing-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button><nav className={menuOpen ? 'landing-links landing-links-open' : 'landing-links'}><a href="#features" onClick={() => setMenuOpen(false)}>Platform</a><a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a><a href="#privacy" onClick={() => setMenuOpen(false)}>Privacy</a><div className="nav-actions"><Link className="nav-login" to="/login">Log in</Link><Link className="button button-primary nav-cta" to={startPath}>Get started <ArrowRight size={15} /></Link></div></nav></header>
    <section className="hero-section"><div className="hero-copy"><div className="hero-kicker"><span className="kicker-icon"><HeartPulse size={14} /></span>A clearer picture of your health</div><h1>Your health story,<br /><span>all in one place.</span></h1><p>Bring your health records together, share them on your terms, and make every appointment feel a little more informed.</p><div className="hero-actions"><Link className="button button-primary button-large" to={startPath}>Explore the platform <ArrowRight size={17} /></Link><a className="text-link" href="#how-it-works">See how it works <ArrowDownRight size={16} /></a></div><div className="hero-proof"><span className="proof-avatars"><i>AM</i><i>MC</i><i>OP</i></span><span>A more connected care experience<br /><strong>Designed around you</strong></span></div></div><DashboardPreview /></section>
    <div className="trust-strip"><span>ONE THOUGHTFUL PLACE FOR</span><div><span><FileText size={16} />Health records</span><span><ShieldCheck size={16} />Your permission</span><span><Activity size={16} />Health history</span><span><Stethoscope size={16} />Care conversations</span></div></div>
    <section className="section section-features" id="features"><div className="section-heading"><span className="eyebrow">A BETTER WAY TO STAY IN THE LOOP</span><h2>Care works better<br />with the full picture.</h2><p>Thoughtful tools make it easier to organize, understand and share your health history.</p></div><div className="feature-grid"><Feature icon={<FileText />} number="01" title="Your records, together" text="Keep reports and visit summaries organized in one easy-to-find timeline." tone="blue" /><Feature icon={<ShieldCheck />} number="02" title="You decide who sees what" text="Give a doctor access when you choose, and take it back whenever you like." tone="teal" /><Feature icon={<Sparkles />} number="03" title="Reports, in plain language" text="Explore a simulated assistant experience designed to help explain common terms." tone="violet" /><Feature icon={<Activity />} number="04" title="See the bigger picture" text="Compare fictional report examples over time and bring better questions to your next visit." tone="amber" /></div></section>
    <section className="section how-section" id="how-it-works"><div className="how-copy"><span className="eyebrow">SIMPLE BY DESIGN</span><h2>Your health records,<br />on your terms.</h2><p>Carefolio gives you a calmer, more connected way to manage the paperwork around your care.</p><Link className="text-link" to={startPath}>Get started <ArrowRight size={16} /></Link></div><div className="steps"><Step number="01" title="Bring it together" text="Add a report or visit summary to build your personal health timeline." /><Step number="02" title="Choose what to share" text="Grant a clinician access for the care conversation you want to have." /><Step number="03" title="Move forward informed" text="Review your history and prepare questions for your next appointment." /></div></section>
    <section className="benefit-section"><div className="benefit-card patient-benefit"><div className="benefit-visual"><div className="floating-doc"><FileCheck2 size={20} /><span><b>Wellness panel</b><small>Added to your timeline</small></span><Check size={16} className="floating-check" /></div><div className="floating-small"><ShieldCheck size={16} /> Access is yours to manage</div></div><div><span className="eyebrow">FOR PATIENTS</span><h2>Feel more prepared<br />for every conversation.</h2><p>Keep your health history close and share relevant reports when it feels right for you.</p><Link className="text-link" to={startPath}>A more organized you <ArrowRight size={16} /></Link></div></div><div className="benefit-card doctor-benefit"><div><span className="eyebrow">FOR CARE TEAMS</span><h2>Start with the context<br />your patient shares.</h2><p>With patient-granted access, clinicians can review the records shared for a more informed visit.</p><Link className="text-link" to={startPath}>Explore the clinician view <ArrowRight size={16} /></Link></div><div className="doctor-visual"><div className="mini-patient"><span className="avatar avatar-patient">AM</span><span><b>Aarav Mehta</b><small>Shared health timeline</small></span><span className="shared-pill">Shared</span></div><div className="mini-timeline"><i /><span>Annual wellness panel <small>18 Apr 2025</small></span></div><div className="mini-timeline"><i /><span>Visit summary <small>20 Feb 2025</small></span></div><div className="doctor-visual-caption"><ShieldCheck size={15} /> Access granted by patient</div></div></div></section>
    <section className="privacy-section" id="privacy"><div className="privacy-icon"><ShieldCheck size={25} /></div><div className="privacy-copy"><span className="eyebrow">PRIVACY STARTS WITH CHOICE</span><h2>Your health information<br />should move with your permission.</h2><p>Carefolio is designed around patient-controlled sharing. This demonstration uses a local development database and is not a certified or production healthcare service. Only share fictional data in this prototype.</p></div><div className="privacy-points"><span><Check size={16} /> You choose what to share</span><span><Check size={16} /> Revoke access when needed</span><span><Check size={16} /> Built for clear visibility</span></div></section>
    <section className="final-cta"><div className="final-cta-mark"><HeartPulse size={21} /></div><span className="eyebrow">YOUR HEALTH, IN CONTEXT</span><h2>Make room for a better<br />care conversation.</h2><p>Start organizing the story that goes with your health.</p><Link className="button button-white button-large" to={startPath}>Create your account <ArrowRight size={17} /></Link></section>
    <footer className="landing-footer"><Link className="brand" to="/"><span className="brand-mark"><HeartPulse size={18} /></span><span>carefolio<span className="brand-period">.</span></span></Link><p>Thoughtful tools for your health story.</p><nav><a href="#features">Platform</a><a href="#privacy">Privacy</a><Link to="/login">Log in</Link></nav><small>© 2025 Carefolio prototype. Fictional demonstration only.</small></footer>
  </div>
}

function DashboardPreview() {
  return (
    <div className="hero-preview" aria-label="Carefolio dashboard preview">
      <div className="preview-window">
        <div className="preview-top">
          <span className="preview-dots"><i /><i /><i /></span>
          <span>carefolio<span className="brand-period">.</span></span>
          <span className="preview-avatar">AM</span>
        </div>
        <div className="preview-body">
          <div className="preview-side">
            <div className="preview-side-mark"><HeartPulse size={15} /></div>
            <i className="active" /><i /><i /><i /><i />
          </div>
          <div className="preview-content">
            <div className="preview-welcome"><div><small>MONDAY, APRIL 21</small><h3>Your health, at a glance.</h3></div><span>•••</span></div>
            <div className="preview-stats">
              <div><small>RECORDS</small><strong>12</strong><span>Across 4 categories</span></div>
              <div><small>SHARED WITH</small><strong>2 <i>care team</i></strong><span>Access on your terms</span></div>
            </div>
            <div className="preview-chart">
              <div className="preview-chart-head"><strong>Health trends</strong><span>Last 6 months⌄</span></div>
              <div className="chart-lines">
                <div className="chart-axis"><i /><i /><i /><i /></div>
                <svg viewBox="0 0 360 94" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 72 C28 64 34 71 60 57 S96 62 120 47 S156 55 180 38 S216 44 240 30 S278 36 300 20 S337 27 360 10" fill="none" stroke="#2869db" strokeWidth="2.5" />
                  <path d="M0 82 C30 77 40 71 65 74 S100 63 125 67 S160 52 183 59 S220 42 244 51 S278 37 300 42 S335 24 360 27" fill="none" stroke="#22a58f" strokeWidth="2" />
                </svg>
              </div>
              <div className="preview-legend"><span><i className="legend-blue" />Vitamin D</span><span><i className="legend-teal" />Hemoglobin</span></div>
            </div>
            <div className="preview-record"><strong>Recent records</strong><div><span className="record-icon"><FileText size={14} /></span><span>Annual wellness panel<small>Lab results · 18 Apr 2025</small></span><ArrowUpRight size={14} /></div></div>
          </div>
        </div>
      </div>
      <div className="preview-float preview-float-top"><span><ShieldCheck size={16} /></span><b>You’re in control</b><small>Access managed by you</small></div>
      <div className="preview-float preview-float-bottom"><span className="floating-trend"><ArrowUpRight size={17} /></span><b>Health history</b><small>In one clear timeline</small></div>
    </div>
  )
}

function Feature({ icon, number, title, text, tone }: { icon: ReactNode; number: string; title: string; text: string; tone: string }) {
  return <article className="feature-card"><div className={`feature-icon ${tone}`}>{icon}</div><span className="feature-number">{number}</span><h3>{title}</h3><p>{text}</p><ArrowUpRight size={17} className="feature-arrow" /></article>
}

function Step({ number, title, text }: { number: string; title: string; text: string }) {
  return <div className="step"><span>{number}</span><div><h3>{title}</h3><p>{text}</p></div></div>
}

export function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!email.includes('@') || password.length < 1) { setError('Enter a valid email address and password.'); return }
    setLoading(true)
    try {
      const response = await api.login(email, password)
      tokenStore.set(response.access_token)
      onLogin(response.user)
      navigate(`/${response.user.role}/dashboard`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to sign in. Please try again.')
    } finally { setLoading(false) }
  }
  return <AuthFrame title="Welcome back" subtitle="Sign in to pick up where you left off."><form className="auth-form" onSubmit={submit} noValidate>
    {error && <Notice tone="red">{error}</Notice>}
    <Field label="Email address"><input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required /></Field>
    <Field label="Password"><span className="password-input"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button></span></Field>
    <Button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} /></Button>
    <div className="auth-separator"><span>New to Carefolio?</span></div><Link className="button button-secondary auth-submit" to="/register">Create an account</Link>
    <p className="auth-note">Your sign-in is sent to the configured local API. Use a fictional development account only.</p>
  </form></AuthFrame>
}

export function RegisterPage({ onRegister }: { onRegister: (user: User) => void }) {
  const navigate = useNavigate()
  const [role, setRole] = useState<'patient' | 'doctor'>('patient')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [specialty, setSpecialty] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (name.trim().length < 2 || !email.includes('@') || password.length < 8 || (role === 'doctor' && !specialty.trim())) {
      setError('Check your details. Use a valid email and a password of at least 8 characters.')
      return
    }
    setLoading(true)
    try {
      const response = await api.register({ name: name.trim(), email, password, role, specialty: role === 'doctor' ? specialty : undefined })
      tokenStore.set(response.access_token)
      onRegister(response.user)
      navigate(`/${response.user.role}/dashboard`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to create your account.')
    } finally { setLoading(false) }
  }
  return <AuthFrame title="Make it your own" subtitle="Create a Carefolio account to get started."><form className="auth-form" onSubmit={submit} noValidate>
    {error && <Notice tone="red">{error}</Notice>}
    <div className="role-picker"><button type="button" className={role === 'patient' ? 'selected' : ''} onClick={() => setRole('patient')}><span>Patient</span><small>Organize your health records</small></button><button type="button" className={role === 'doctor' ? 'selected' : ''} onClick={() => setRole('doctor')}><span>Doctor</span><small>View records shared with you</small></button></div>
    <Field label="Full name"><input value={name} onChange={e => setName(e.target.value)} autoComplete="name" placeholder="Your name" required /></Field>
    <Field label="Email address"><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" required /></Field>
    {role === 'doctor' && <Field label="Specialty"><input value={specialty} onChange={e => setSpecialty(e.target.value)} placeholder="e.g. Primary care" required /></Field>}
    <Field label="Password"><span className="password-input"><input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" required minLength={8} /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button></span></Field>
    <Button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Creating account…' : 'Create account'} <ArrowRight size={16} /></Button>
    <p className="auth-note">Registration is sent to your configured API. No admin accounts can be created here.</p>
    <div className="auth-separator"><span>Already have an account?</span></div><Link className="text-link auth-login-link" to="/login">Sign in instead</Link>
  </form></AuthFrame>
}

function AuthFrame({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return <main className="auth-page"><section className="auth-brand-panel"><Link className="brand" to="/"><span className="brand-mark"><HeartPulse size={19} /></span><span>carefolio<span className="brand-period">.</span></span></Link><div className="auth-panel-copy"><div className="auth-panel-art"><div className="auth-art-circle"><HeartPulse size={36} /></div><div className="auth-art-line line-one" /><div className="auth-art-line line-two" /><div className="auth-art-card"><ShieldCheck size={18} /><span>Care, in context.</span></div></div><span className="eyebrow">YOUR HEALTH, IN CONTEXT</span><h2>A more connected<br />care conversation.</h2><p>One place to organize your history and choose what you share.</p></div><span className="auth-panel-footer">A Carefolio prototype · Use fictional data only</span></section><section className="auth-main"><Link className="auth-back" to="/">← Back to home</Link><div className="auth-card"><div className="auth-card-heading"><span className="eyebrow">WELCOME TO CAREFOLIO</span><h1>{title}</h1><p>{subtitle}</p></div>{children}</div><small className="auth-legal">By continuing, you agree to use this prototype with fictional development data.</small></section></main>
}
