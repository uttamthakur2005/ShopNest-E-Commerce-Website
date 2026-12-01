import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, CircleAlert, X } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismissToast = useCallback((id) => {
    const timer = timers.current.get(id)
    if (timer) window.clearTimeout(timer)
    timers.current.delete(id)
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts((current) => [...current, { id, message, type }])
    timers.current.set(id, window.setTimeout(() => dismissToast(id), 4200))
  }, [dismissToast])

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed right-4 top-4 z-[100] flex w-[min(420px,calc(100vw-2rem))] flex-col gap-3" aria-live="polite" aria-atomic="false">
        <AnimatePresence>
          {toasts.map((toast) => {
            const success = toast.type === 'success'
            const Icon = success ? CheckCircle2 : CircleAlert
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 24, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, scale: 0.96 }}
                role={success ? 'status' : 'alert'}
                className={`flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-xl ${success ? 'border-forest/20' : 'border-clay/30'}`}
              >
                <Icon className={`mt-0.5 shrink-0 ${success ? 'text-forest' : 'text-clay'}`} size={22} />
                <p className="flex-1 text-sm font-bold leading-6 text-ink sm:text-base">{toast.message}</p>
                <button onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification" className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted transition hover:bg-paper hover:text-ink">
                  <X size={17} />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within a ToastProvider')
  return context
}
