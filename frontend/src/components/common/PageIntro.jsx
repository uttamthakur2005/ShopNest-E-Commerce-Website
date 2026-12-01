import { motion } from 'framer-motion'

export default function PageIntro({ label, title, description, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-9 flex flex-col justify-between gap-5 md:flex-row md:items-end"
    >
      <div>
        {label && <p className="eyebrow">{label}</p>}
        <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.055em] sm:text-5xl lg:text-6xl">{title}</h1>
        {description && <p className="mt-4 max-w-2xl text-lg leading-8 text-muted">{description}</p>}
      </div>
      {children}
    </motion.div>
  )
}
