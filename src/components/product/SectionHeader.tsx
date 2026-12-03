import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export function SectionHeader({
  eyebrow, title, subtitle, action,
}: { eyebrow?: string; title: string; subtitle?: string; action?: { label: string; to: string } }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="mt-1.5 text-h2 text-balance">{title}</h2>
        {subtitle && <p className="mt-2 max-w-xl text-small text-muted">{subtitle}</p>}
      </div>
      {action && (
        <Link to={action.to} className="group inline-flex items-center gap-1.5 text-small text-ink transition-colors hover:text-accent">
          {action.label}
          <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  )
}

export function Section({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={`py-12 sm:py-16 ${className ?? ''}`}>{children}</section>
}
