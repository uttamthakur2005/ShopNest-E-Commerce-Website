export default function Loading({ label = 'Loading your good finds…' }) {
  return (
    <div className="flex min-h-[36vh] items-center justify-center gap-3 text-lg font-semibold text-muted">
      <span className="h-3 w-3 animate-ping rounded-full bg-forest" />
      {label}
    </div>
  )
}
