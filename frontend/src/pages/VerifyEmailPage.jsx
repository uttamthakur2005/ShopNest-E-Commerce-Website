import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, MailCheck } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { Notice } from '../components/common'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState(searchParams.get('email') || '')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const verify = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setBusy(true)
    try {
      const { data } = await api.post('/users/verify-email', { email, otp })
      if (data.token && data.user) {
        login(data.token, data.user)
        navigate('/', { replace: true })
        return
      }
      setSuccess(data.message || 'Your email is verified. You can sign in now.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not verify this code.')
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    setError('')
    setSuccess('')
    setBusy(true)
    try {
      const { data } = await api.post('/users/resend-verification', { email })
      setSuccess(data.message)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not resend your verification code.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="page-container flex min-h-[70vh] items-center justify-center py-14">
      <div className="w-full max-w-[560px] rounded-[30px] border border-line bg-white p-7 shadow-soft sm:p-10">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-lime/50 text-forest"><MailCheck size={30} /></span>
        <p className="eyebrow mt-7">One quick check</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-[-.05em] sm:text-5xl">Verify your email.</h1>
        <p className="mt-4 text-lg leading-8 text-muted">Enter the six-digit code we sent you. It expires after 10 minutes.</p>
        <form onSubmit={verify} className="mt-7 space-y-5">
          <label className="field-label">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="field-label">Verification code<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" className="tracking-[.35em]" /></label>
          {error && <Notice>{error}</Notice>}
          {success && <Notice type="success">{success}</Notice>}
          <button disabled={busy} className="button-dark w-full">{busy ? 'Checking…' : 'Verify email'} <ArrowRight size={18} /></button>
        </form>
        <button disabled={busy || !email} onClick={resend} className="mt-5 w-full text-center text-sm font-extrabold text-forest hover:underline disabled:opacity-50">Didn’t get a code? Send a new one</button>
        {success.includes('verified') && <Link to="/login" className="button-outline mt-4 w-full">Go to sign in</Link>}
      </div>
    </section>
  )
}
