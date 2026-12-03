import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Info, Mail } from 'lucide-react'
import { requestCode, verifyCode } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { useSettings } from '@/contexts/SettingsContext'
import { useToast } from '@/contexts/ToastContext'
import { cn } from '@/lib/cn'
import { emailValid } from '@/lib/validation'
import { Seo } from '@/components/layout/Seo'
import { Button, Field, Input } from '@/components/ui/primitives'

const CODE_LENGTH = 6

export default function SignIn() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { profile, refresh } = useAuth()
  const { settings } = useSettings()
  const { toast } = useToast()
  const next = params.get('next') || '/'

  const [stage, setStage] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(''))
  const [demoCode, setDemoCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  useEffect(() => {
    if (stage === 'code') window.setTimeout(() => inputs.current[0]?.focus(), 40)
  }, [stage])

  if (profile) return <Navigate to={next} replace />

  const send = async () => {
    if (!emailValid(email)) {
      setEmailError('Enter a valid email address.')
      return
    }
    setSending(true)
    setEmailError(null)
    setError(null)
    try {
      const result = await requestCode(email)
      setDemoCode(result.demoCode)
      setStage('code')
      setCooldown(60)
      setCode(Array(CODE_LENGTH).fill(''))
      toast('Code generated. Check the demo notice below.', { variant: 'info' })
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : 'Could not send a code.')
    } finally {
      setSending(false)
    }
  }

  const verify = async (value?: string) => {
    const entered = (value ?? code.join('')).replace(/\s/g, '')
    if (entered.length !== CODE_LENGTH) {
      setError('Enter all six digits.')
      return
    }
    setVerifying(true)
    setError(null)
    try {
      await verifyCode(email, entered)
      refresh()
      toast('Signed in. Welcome back.')
      navigate(next, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That code did not work.')
      setCode(Array(CODE_LENGTH).fill(''))
      inputs.current[0]?.focus()
    } finally {
      setVerifying(false)
    }
  }

  const setDigit = (index: number, value: string) => {
    const digits = value.replace(/\D/g, '')
    if (!digits) {
      setCode((prev) => prev.map((digit, i) => (i === index ? '' : digit)))
      return
    }
    setCode((prev) => {
      const nextCode = [...prev]
      digits.split('').forEach((digit, offset) => {
        if (index + offset < CODE_LENGTH) nextCode[index + offset] = digit
      })
      return nextCode
    })
    const focusIndex = Math.min(index + digits.length, CODE_LENGTH - 1)
    inputs.current[focusIndex]?.focus()
    const joined = code.map((digit, i) => (i >= index && i < index + digits.length ? digits[i - index] : digit)).join('')
    if (joined.length === CODE_LENGTH) void verify(joined)
  }

  const onKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
    if (event.key === 'ArrowLeft' && index > 0) inputs.current[index - 1]?.focus()
    if (event.key === 'ArrowRight' && index < CODE_LENGTH - 1) inputs.current[index + 1]?.focus()
  }

  const onPaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH)
    if (!pasted) return
    event.preventDefault()
    setCode(pasted.split('').concat(Array(CODE_LENGTH).fill('')).slice(0, CODE_LENGTH))
    if (pasted.length === CODE_LENGTH) void verify(pasted)
  }

  return (
    <>
      <Seo title="Sign in" description="Sign in to Atelier Market with a one-time code sent to your email." />
      <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
        <div className="flex items-center justify-center px-4 py-12 sm:px-8">
          <div className="w-full max-w-sm">
            <p className="eyebrow">{stage === 'email' ? 'Sign in' : 'Check your email'}</p>
            <h1 className="mt-2 text-h1">{stage === 'email' ? 'Welcome back' : 'Enter your code'}</h1>
            <p className="mt-2 text-small text-muted">
              {stage === 'email'
                ? 'No passwords here. We send a six-digit code and you are in.'
                : `We generated a six-digit code for ${email}.`}
            </p>

            {stage === 'email' ? (
              <form
                className="mt-8 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault()
                  void send()
                }}
                noValidate
              >
                <Field label="Email address" htmlFor="signin-email" error={emailError ?? undefined} required>
                  <Input
                    id="signin-email"
                    type="email"
                    value={email}
                    invalid={Boolean(emailError)}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      if (emailError) setEmailError(null)
                    }}
                    placeholder="you@example.com"
                    autoComplete="email"
                    autoFocus
                  />
                </Field>
                <Button type="submit" fullWidth loading={sending}>
                  <Mail size={15} /> Send code
                </Button>
                <p className="text-caption text-muted">
                  First sign-in creates a buyer account. The first account on a new marketplace becomes the owner.
                </p>
              </form>
            ) : (
              <div className="mt-8">
                <div className="flex justify-between gap-2" role="group" aria-label="Six digit code">
                  {code.map((digit, index) => (
                    <input
                      key={index}
                      ref={(node) => { inputs.current[index] = node }}
                      value={digit}
                      onChange={(event) => setDigit(index, event.target.value)}
                      onKeyDown={(event) => onKeyDown(index, event)}
                      onPaste={onPaste}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={CODE_LENGTH}
                      aria-label={`Digit ${index + 1}`}
                      className={cn(
                        'h-14 w-full rounded-sm border bg-surface text-center font-display text-[1.5rem] transition-colors focus:border-accent focus:outline-none',
                        error ? 'border-danger' : 'border-line',
                      )}
                    />
                  ))}
                </div>

                {error && <p className="mt-3 text-caption font-medium text-danger" role="alert">{error}</p>}

                {demoCode && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-md border border-accent/30 bg-accent/5 px-3.5 py-3">
                    <Info size={15} className="mt-0.5 shrink-0 text-accent" />
                    <p className="text-caption text-muted">
                      Demo environment: no email is sent. Your code is{' '}
                      <span className="font-display text-[15px] tracking-[0.14em] text-ink">{demoCode}</span>
                    </p>
                  </div>
                )}

                <Button className="mt-5" fullWidth loading={verifying} onClick={() => void verify()}>
                  Verify and continue
                </Button>

                <div className="mt-4 flex items-center justify-between text-caption">
                  <button
                    type="button"
                    onClick={() => {
                      setStage('email')
                      setCode(Array(CODE_LENGTH).fill(''))
                      setError(null)
                      setDemoCode(null)
                    }}
                    className="inline-flex items-center gap-1 text-muted hover:text-ink"
                  >
                    <ArrowLeft size={12} /> Change email
                  </button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || sending}
                    onClick={() => void send()}
                    className={cn('text-accent underline underline-offset-4', cooldown > 0 && 'text-muted no-underline')}
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                  </button>
                </div>
              </div>
            )}

            <p className="mt-8 text-caption text-muted">
              By continuing you agree to the demonstration terms of {settings.site_name}.{' '}
              <Link to="/" className="link-underline text-ink">Back to the storefront</Link>
            </p>
          </div>
        </div>

        <div className="relative hidden lg:block">
          <img src="/img/b1.webp" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-ink/40" aria-hidden />
          <figure className="absolute bottom-10 left-10 right-10 max-w-md rounded-md bg-surface/95 p-6 shadow-lift backdrop-blur">
            <blockquote className="font-display text-[1.25rem] leading-snug text-ink">
              “I have bought three bodies here and every listing described the wear more precisely than I would have.”
            </blockquote>
            <figcaption className="mt-3 text-caption text-muted">Ada Whitfield · Bristol, England</figcaption>
          </figure>
        </div>
      </div>
    </>
  )
}
