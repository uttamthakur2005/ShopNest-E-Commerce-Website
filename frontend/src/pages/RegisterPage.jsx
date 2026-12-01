import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Leaf } from 'lucide-react'
import api from '../services/api'
import { Notice } from '../components/common'

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await api.post('/users/register', form)
      navigate(`/verify-email?email=${encodeURIComponent(form.email)}`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create your account.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="page-container grid min-h-[72vh] items-center gap-12 py-12 lg:grid-cols-[.85fr_1fr]">
      <div className="mx-auto w-full max-w-[500px]">
        <p className="eyebrow">Join the good list</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-[-.05em] sm:text-5xl">Make yourself at home.</h1>
        <p className="mt-3 text-lg leading-7 text-muted">Create an account to save your details and keep tabs on your orders.</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="field-label">Your name<input required minLength={2} autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="How should we call you?" /></label>
          <label className="field-label">Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
          <label className="field-label">Password<input required minLength={6} type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 6 characters" /></label>
          {error && <Notice>{error}</Notice>}
          <button disabled={busy} className="button-dark w-full">{busy ? 'Creating your account…' : 'Create account'} <ArrowRight size={18} /></button>
          <p className="text-sm leading-6 text-muted">We’ll email you a verification code. Verify it to finish setting up your account and continue to the store.</p>
        </form>
        <p className="mt-7 text-center text-base font-semibold text-muted">Already have an account? <Link to="/login" className="font-extrabold text-forest underline decoration-lime decoration-2 underline-offset-4">Sign in</Link></p>
      </div>
      <div className="auth-story hidden min-h-[520px] flex-col justify-between rounded-[32px] p-10 lg:flex">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-lime text-forest"><Leaf size={29} /></div>
        <div><p className="eyebrow text-lime">Find your everyday</p><h2 className="mt-4 max-w-xl font-display text-5xl font-extrabold leading-tight tracking-[-.055em] text-white">A little more lovely, every day.</h2><p className="mt-5 max-w-md text-lg leading-8 text-white/70">Thoughtful objects, useful finds, and small upgrades that just feel right.</p></div>
        <p className="text-sm font-bold text-white/50">GOOD THINGS LIVE HERE · SHOPNEST</p>
      </div>
    </section>
  )
}
