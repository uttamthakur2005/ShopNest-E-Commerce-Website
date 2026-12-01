import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Leaf, LockKeyhole } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { Notice } from '../components/common'

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { data } = await api.post('/users/login', form)
      login(data.token, data.user)
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not sign in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="page-container grid min-h-[72vh] items-center gap-12 py-12 lg:grid-cols-[1fr_.85fr]">
      <div className="auth-story hidden min-h-[520px] flex-col justify-between rounded-[32px] p-10 lg:flex">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-lime text-forest"><Leaf size={29} /></div>
        <div><p className="eyebrow text-lime">Welcome back</p><h1 className="mt-4 max-w-xl font-display text-5xl font-extrabold leading-tight tracking-[-.055em] text-white">Your everyday favourites are waiting.</h1><p className="mt-5 max-w-md text-lg leading-8 text-white/70">Sign in to pick up right where you left off.</p></div>
        <p className="text-sm font-bold text-white/50">GOOD THINGS LIVE HERE · SHOPNEST</p>
      </div>
      <div className="mx-auto w-full max-w-[500px]">
        <p className="eyebrow">Your ShopNest account</p>
        <h2 className="mt-3 font-display text-4xl font-extrabold tracking-[-.05em] sm:text-5xl">Good to see you.</h2>
        <p className="mt-3 text-lg leading-7 text-muted">Sign in to see your bag, orders, and the good stuff you saved.</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="field-label">Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
          <label className="field-label">Password<input required type="password" autoComplete="current-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Your password" /></label>
          {error && <Notice>{error}</Notice>}
          <button disabled={busy} className="button-dark w-full">{busy ? 'Signing you in…' : 'Sign in'} <ArrowRight size={18} /></button>
        </form>
        <p className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-muted"><LockKeyhole size={15} /> Your account is protected.</p>
        <p className="mt-8 text-center text-base font-semibold text-muted">New around here? <Link to="/register" className="font-extrabold text-forest underline decoration-lime decoration-2 underline-offset-4">Create an account</Link></p>
      </div>
    </section>
  )
}
