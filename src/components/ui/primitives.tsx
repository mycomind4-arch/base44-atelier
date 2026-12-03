import {
  forwardRef, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react'
import { Camera, ChevronLeft, ChevronRight, ImageOff, Loader2, Star } from 'lucide-react'
import { cn } from '@/lib/cn'

/* --------------------------------- button -------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'subtle'
type ButtonSize = 'sm' | 'md' | 'lg'

const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-sm font-medium transition-all duration-150 ease-atelier disabled:cursor-not-allowed disabled:opacity-50'

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-ink hover:brightness-110 active:brightness-95 shadow-card',
  secondary: 'border border-line bg-transparent text-ink hover:border-ink/40 hover:bg-surface-2',
  ghost: 'text-ink hover:bg-surface-2',
  destructive: 'border border-danger/40 bg-transparent text-danger hover:bg-danger/10',
  subtle: 'bg-surface-2 text-ink hover:bg-line/60',
}

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-small',
  md: 'h-11 px-5 text-small',
  lg: 'h-12 px-7 text-body',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  fullWidth?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', loading, fullWidth, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(buttonBase, buttonVariants[variant], buttonSizes[size], fullWidth && 'w-full', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 size={15} className="animate-spin" aria-hidden />}
      {children}
    </button>
  )
})

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  size?: 'sm' | 'md'
  active?: boolean
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { className, label, size = 'md', active, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center justify-center rounded-sm text-ink transition-colors duration-150 hover:bg-surface-2 disabled:opacity-40',
        size === 'sm' ? 'h-9 w-9' : 'h-11 w-11',
        active && 'text-accent',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
})

/* --------------------------------- fields -------------------------------- */

const controlClass =
  'w-full rounded-sm border border-line bg-surface px-3 text-body text-ink placeholder:text-muted/70 transition-colors duration-150 hover:border-ink/25 focus:border-accent focus:outline-none focus-visible:outline-none disabled:opacity-60'

export interface FieldProps {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function Field({ label, htmlFor, hint, error, required, children, className }: FieldProps) {
  return (
    <div className={cn('w-full', className)}>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {required && <span className="ml-1 text-accent">*</span>}
      </label>
      {children}
      {error ? (
        <p className="field-error" id={htmlFor ? `${htmlFor}-error` : undefined}>
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint" id={htmlFor ? `${htmlFor}-hint` : undefined}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ className, invalid, ...props }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid && props.id ? `${props.id}-error` : props.id ? `${props.id}-hint` : undefined}
      className={cn(controlClass, 'h-11', invalid && 'border-danger focus:border-danger', className)}
      {...props}
    />
  )
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ className, invalid, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(controlClass, 'min-h-28 resize-y py-2.5 leading-relaxed', invalid && 'border-danger', className)}
        {...props}
      />
    )
  },
)

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <select ref={ref} className={cn(controlClass, 'h-11 cursor-pointer appearance-none bg-[length:16px] pr-9', className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236B6459' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 10px center',
      }}
      {...props}
    >
      {children}
    </select>
  )
})

export function Checkbox({
  label, checked, onChange, description, id,
}: { label: string; checked: boolean; onChange: (next: boolean) => void; description?: string; id?: string }) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <div className="flex items-start gap-2.5">
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-sm border-line accent-accent"
      />
      <label htmlFor={inputId} className="cursor-pointer text-small text-ink">
        {label}
        {description && <span className="mt-0.5 block text-caption text-muted">{description}</span>}
      </label>
    </div>
  )
}

/* ------------------------------- indicators ------------------------------ */

type BadgeTone = 'neutral' | 'accent' | 'olive' | 'success' | 'danger' | 'outline'

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-surface-2 text-ink/80',
  accent: 'bg-accent/12 text-accent',
  olive: 'bg-olive/12 text-olive',
  success: 'bg-success/12 text-success',
  danger: 'bg-danger/12 text-danger',
  outline: 'border border-line text-muted',
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: BadgeTone; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-caption font-medium uppercase tracking-[0.06em]',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Avatar({ name, src, size = 40 }: { name: string; src?: string | null; size?: number }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-pill bg-surface-2 font-medium text-ink/70"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      aria-hidden
    >
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials || '?'}
    </span>
  )
}

export function Rating({ value, count, size = 14, showValue = false }: { value: number; count?: number; size?: number; showValue?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100))
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`Rated ${value} out of 5`}>
      <span className="relative inline-flex" style={{ height: size }}>
        <span className="flex text-line">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} size={size} strokeWidth={1.5} aria-hidden />
          ))}
        </span>
        <span className="absolute inset-0 flex overflow-hidden text-accent" style={{ width: `${pct}%` }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} size={size} strokeWidth={1.5} fill="currentColor" aria-hidden />
          ))}
        </span>
      </span>
      {showValue && <span className="text-caption font-medium text-ink">{value.toFixed(1)}</span>}
      {typeof count === 'number' && <span className="text-caption text-muted">({count})</span>}
    </span>
  )
}

export function RatingInput({ value, onChange, size = 24 }: { value: number; onChange: (next: number) => void; size?: number }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(star)}
          className="rounded-sm p-0.5 text-line transition-colors hover:text-accent"
        >
          <Star size={size} strokeWidth={1.5} className={cn((hover || value) >= star && 'text-accent')} fill={(hover || value) >= star ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  )
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-small text-muted">
      <Loader2 size={16} className="animate-spin" aria-hidden />
      {label}
    </span>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-sm', className)} aria-hidden />
}

export function StatCard({
  label, value, caption, trend, icon,
}: { label: string; value: ReactNode; caption?: string; trend?: 'up' | 'down' | 'flat'; icon?: ReactNode }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow">{label}</p>
        {icon && <span className="text-muted">{icon}</span>}
      </div>
      <p className="mt-3 font-display text-[1.75rem] leading-none tracking-tight">{value}</p>
      {caption && (
        <p
          className={cn(
            'mt-2 text-caption',
            trend === 'up' ? 'text-success' : trend === 'down' ? 'text-danger' : 'text-muted',
          )}
        >
          {caption}
        </p>
      )}
    </div>
  )
}

export function EmptyState({
  title, description, action, secondary, icon,
}: { title: string; description?: string; action?: ReactNode; secondary?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-line bg-surface/60 px-6 py-16 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-pill bg-surface-2 text-muted">
        {icon ?? <Camera size={20} strokeWidth={1.5} />}
      </span>
      <h3 className="text-h3">{title}</h3>
      {description && <p className="mt-2 max-w-md text-small text-muted">{description}</p>}
      {(action || secondary) && <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{action}{secondary}</div>}
    </div>
  )
}

export function Tabs({
  tabs, value, onChange, className,
}: { tabs: { value: string; label: string; count?: number }[]; value: string; onChange: (next: string) => void; className?: string }) {
  return (
    <div className={cn('flex gap-1 overflow-x-auto border-b border-line hide-scrollbar', className)} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          role="tab"
          type="button"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            'relative whitespace-nowrap px-3 pb-2.5 pt-2 text-small transition-colors',
            value === tab.value ? 'text-ink' : 'text-muted hover:text-ink',
          )}
        >
          {tab.label}
          {typeof tab.count === 'number' && <span className="ml-1.5 text-caption text-muted">{tab.count}</span>}
          {value === tab.value && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" />}
        </button>
      ))}
    </div>
  )
}

export function Pagination({
  page, pageCount, onChange,
}: { page: number; pageCount: number; onChange: (next: number) => void }) {
  if (pageCount <= 1) return null
  const pages: (number | 'gap')[] = []
  for (let i = 1; i <= pageCount; i += 1) {
    if (i === 1 || i === pageCount || Math.abs(i - page) <= 1) pages.push(i)
    else if (pages[pages.length - 1] !== 'gap') pages.push('gap')
  }
  return (
    <nav className="flex items-center justify-center gap-1" aria-label="Pagination">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className="flex h-9 w-9 items-center justify-center rounded-sm border border-line text-ink transition-colors hover:bg-surface-2 disabled:opacity-40"
      >
        <ChevronLeft size={16} />
      </button>
      {pages.map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} className="px-1 text-muted">…</span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? 'page' : undefined}
            className={cn(
              'h-9 min-w-9 rounded-sm px-2 text-small transition-colors',
              item === page ? 'bg-ink text-bg' : 'border border-line text-ink hover:bg-surface-2',
            )}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pageCount}
        aria-label="Next page"
        className="flex h-9 w-9 items-center justify-center rounded-sm border border-line text-ink transition-colors hover:bg-surface-2 disabled:opacity-40"
      >
        <ChevronRight size={16} />
      </button>
    </nav>
  )
}

export function TagChip({
  children, selected, onClick, as = 'button',
}: { children: ReactNode; selected?: boolean; onClick?: () => void; as?: 'button' | 'span' }) {
  const cls = cn(
    'inline-flex items-center gap-1 rounded-pill border px-2.5 py-1 text-caption transition-colors',
    selected ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:border-ink/30 hover:text-ink',
  )
  if (as === 'span') return <span className={cls}>{children}</span>
  return (
    <button type="button" onClick={onClick} className={cls} aria-pressed={selected}>
      {children}
    </button>
  )
}

/* ---------------------------------- image -------------------------------- */

export function ImageFrame({
  src, alt, className, imgClassName, ratio = 'aspect-[4/5]', priority, rounded = 'rounded-md', children,
}: {
  src?: string
  alt: string
  className?: string
  imgClassName?: string
  ratio?: string
  priority?: boolean
  rounded?: string
  children?: ReactNode
}) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(src ? 'loading' : 'error')
  return (
    <div className={cn('relative overflow-hidden bg-surface-2', rounded, ratio, className)}>
      {state !== 'ready' && (
        <div className="grain absolute inset-0 flex items-center justify-center bg-surface-2 text-muted/60">
          {state === 'error' ? <ImageOff size={22} strokeWidth={1.25} aria-hidden /> : <Camera size={22} strokeWidth={1.25} aria-hidden />}
        </div>
      )}
      {src && state !== 'error' && (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setState('ready')}
          onError={() => setState('error')}
          className={cn(
            'h-full w-full object-cover transition-all duration-500 ease-atelier',
            state === 'ready' ? 'opacity-100 blur-0' : 'opacity-0 blur-md',
            imgClassName,
          )}
        />
      )}
      {children}
    </div>
  )
}
