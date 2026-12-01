import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, KeyRound, Leaf, ShieldCheck } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { Notice } from '../components/common'

export default function AdminLoginPage() {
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
      const { data } = await api.post('/users/admin-login', form)
      if (data.user?.role !== 'admin') {
        setError('This account does not have administrator access.')
        return
      }

      login(data.token, data.user)
      navigate('/admin/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Admin sign-in failed. Check your credentials and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="page-container grid min-h-[76vh] items-center gap-10 py-12 lg:grid-cols-[1fr_.85fr]">
      <div className="auth-story hidden min-h-[520px] flex-col justify-between rounded-[32px] p-10 lg:flex">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-lime text-forest"><Leaf size={29} /></div>
        <div>
          <p className="eyebrow text-lime">ShopNest control room</p>
          <h1 className="mt-4 max-w-xl font-display text-5xl font-extrabold leading-tight tracking-[-.055em] text-white">Good things, running smoothly.</h1>
          <p className="mt-5 max-w-md text-lg leading-8 text-white/70">Sign in with your administrator account to manage the store.</p>
        </div>
        <p className="text-sm font-bold text-white/50">PRIVATE ADMIN ACCESS · SHOPNEST</p>
      </div>

      <div className="mx-auto w-full max-w-[500px]">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-lime/60 text-forest"><ShieldCheck size={27} /></span>
        <p className="eyebrow mt-7">Administrator access</p>
        <h2 className="mt-3 font-display text-4xl font-extrabold tracking-[-.05em] sm:text-5xl">Welcome back.</h2>
        <p className="mt-3 text-lg leading-7 text-muted">Enter your admin email and password to open your dashboard.</p>

        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="field-label">Admin email
            <input required type="email" autoComplete="username" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="admin@example.com" />
          </label>
          <label className="field-label">Password
            <input required type="password" autoComplete="current-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Your admin password" />
          </label>
          {error && <Notice>{error}</Notice>}
          <button type="submit" disabled={busy} className="button-dark w-full">
            <KeyRound size={18} /> {busy ? 'Signing in…' : 'Sign in to admin'} <ArrowRight size={18} />
          </button>
        </form>

        <p className="mt-7 text-center text-sm font-semibold text-muted">
          Not an administrator? <Link to="/login" className="font-extrabold text-forest underline decoration-lime decoration-2 underline-offset-4">Go to customer sign in</Link>
        </p>
      </div>
    </section>
  )
}
