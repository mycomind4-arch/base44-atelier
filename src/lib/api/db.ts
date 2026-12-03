import { buildSeed, type SeedDatabase } from '@/data/seed'

export type Database = SeedDatabase

const DB_KEY = 'atelier.market.db.v1'
const SESSION_KEY = 'atelier.market.session.v1'
const OTP_KEY = 'atelier.market.otp.v1'
const RATE_KEY = 'atelier.market.ratelimit.v1'

let cache: Database | null = null
const listeners = new Set<() => void>()

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function readStored(): Database | null {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Database
    if (!parsed || !Array.isArray(parsed.products) || !parsed.settings) return null
    return parsed
  } catch {
    return null
  }
}

export function getDb(): Database {
  if (cache) return cache
  const stored = readStored()
  if (stored) {
    cache = stored
    return cache
  }
  // Seed once, idempotently: if the catalog is empty we build fixtures.
  cache = buildSeed(new Date())
  persist()
  return cache
}

export function persist() {
  if (!cache) return
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(cache))
  } catch {
    /* storage full or unavailable: the session still works in memory */
  }
}

export function emit() {
  listeners.forEach((fn) => fn())
}

export function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** Mutate the database inside a single synchronous block, then persist and notify. */
export function mutate<T>(fn: (db: Database) => T): T {
  const db = getDb()
  const result = fn(db)
  persist()
  emit()
  return result
}

export function resetDatabase() {
  cache = buildSeed(new Date())
  persist()
  emit()
}

export const uid = (prefix: string) => {
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${Date.now().toString(36)}${rand}`
}

export const nowIso = () => new Date().toISOString()

export const delay = (ms = 60) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/* ---------------------------- session ---------------------------- */

export interface Session {
  user_id: string
}

export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

export function writeSession(session: Session | null) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore */
  }
}

/* ---------------------------- one-time codes ---------------------------- */

export interface OtpRecord {
  email: string
  code: string
  expires_at: number
  attempts: number
}

export function readOtp(): OtpRecord | null {
  try {
    const raw = localStorage.getItem(OTP_KEY)
    return raw ? (JSON.parse(raw) as OtpRecord) : null
  } catch {
    return null
  }
}

export function writeOtp(record: OtpRecord | null) {
  try {
    if (record) localStorage.setItem(OTP_KEY, JSON.stringify(record))
    else localStorage.removeItem(OTP_KEY)
  } catch {
    /* ignore */
  }
}

export function readRateLimit(): Record<string, number[]> {
  try {
    const raw = localStorage.getItem(RATE_KEY)
    return raw ? (JSON.parse(raw) as Record<string, number[]>) : {}
  } catch {
    return {}
  }
}

export function writeRateLimit(value: Record<string, number[]>) {
  try {
    localStorage.setItem(RATE_KEY, JSON.stringify(value))
  } catch {
    /* ignore */
  }
}

export { clone }
