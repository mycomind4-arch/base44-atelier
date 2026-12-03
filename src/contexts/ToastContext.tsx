import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { AlertCircle, Check, Info, X } from 'lucide-react'
import { cn } from '@/lib/cn'

type ToastVariant = 'success' | 'error' | 'info'
interface Toast {
  id: number
  message: string
  variant: ToastVariant
  action?: { label: string; onClick: () => void }
}
interface ToastValue {
  toast: (message: string, options?: { variant?: ToastVariant; action?: Toast['action'] }) => void
}

const ToastContext = createContext<ToastValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback<ToastValue['toast']>((message, options) => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev.slice(-2), { id, message, variant: options?.variant ?? 'success', action: options?.action }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
        role="region"
        aria-label="Notifications"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            aria-live="polite"
            className={cn(
              'pointer-events-auto flex w-full max-w-sm animate-slide-in items-start gap-3 rounded-md border px-4 py-3 text-small shadow-lift',
              item.variant === 'error'
                ? 'border-danger/40 bg-surface text-ink'
                : item.variant === 'info'
                  ? 'border-line bg-surface text-ink'
                  : 'border-success/40 bg-surface text-ink',
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                item.variant === 'error'
                  ? 'bg-danger/15 text-danger'
                  : item.variant === 'info'
                    ? 'bg-accent/15 text-accent'
                    : 'bg-success/15 text-success',
              )}
            >
              {item.variant === 'error' ? <AlertCircle size={13} /> : item.variant === 'info' ? <Info size={13} /> : <Check size={13} />}
            </span>
            <div className="flex-1">
              <p className="leading-snug">{item.message}</p>
              {item.action && (
                <button
                  type="button"
                  onClick={() => {
                    item.action?.onClick()
                    dismiss(item.id)
                  }}
                  className="mt-1.5 text-caption font-medium text-accent underline underline-offset-4"
                >
                  {item.action.label}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="-mr-1 -mt-0.5 rounded-sm p-1 text-muted transition-colors hover:text-ink"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
