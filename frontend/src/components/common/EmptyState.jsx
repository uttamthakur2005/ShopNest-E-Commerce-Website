import { ShoppingBag } from 'lucide-react'

export default function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-white/50 px-6 py-16 text-center">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-lime/50 text-forest">
        <ShoppingBag size={28} />
      </span>
      <h2 className="mt-5 font-display text-2xl font-extrabold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-base leading-7 text-muted">{description}</p>
      {action}
    </div>
  )
}
