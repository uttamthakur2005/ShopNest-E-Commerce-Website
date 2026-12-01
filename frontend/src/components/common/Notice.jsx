export default function Notice({ children, type = 'error' }) {
  return (
    <div role="alert" className={`rounded-2xl border px-5 py-4 text-base font-semibold ${type === 'success' ? 'border-forest/20 bg-forest/5 text-forest' : 'border-clay/25 bg-clay/10 text-[#9b432b]'}`}>
      {children}
    </div>
  )
}
