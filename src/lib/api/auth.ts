import type { Address, CurrencyCode, Profile } from '@/types'
import {
  delay, getDb, mutate, nowIso, readOtp, readRateLimit, readSession, uid, writeOtp, writeRateLimit, writeSession,
} from './db'
import { ApiError } from './shared'

const CODE_TTL_MS = 10 * 60 * 1000
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX = 5

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function displayNameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? 'Collector'
  return local
    .replace(/[._-]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
    .slice(0, 60) || 'Collector'
}

export function getCurrentUser(): Profile | null {
  const session = readSession()
  if (!session) return null
  const profile = getDb().profiles.find((p) => p.id === session.user_id)
  if (!profile) return null
  return { ...profile }
}

export function requireUser(): Profile {
  const profile = getCurrentUser()
  if (!profile) throw new ApiError('You need to sign in to do that.', 'unauthenticated')
  if (profile.status === 'banned') throw new ApiError('This account is suspended.', 'banned')
  return profile
}

export function requireRole(roles: Profile['role'][]): Profile {
  const profile = requireUser()
  if (!roles.includes(profile.role)) throw new ApiError('This area is not available for your account.', 'forbidden')
  return profile
}

export interface RequestCodeResult {
  email: string
  /** Present only in the local demo environment, where no email is actually sent. */
  demoCode: string
  expiresInMinutes: number
}

export async function requestCode(rawEmail: string): Promise<RequestCodeResult> {
  const email = rawEmail.trim().toLowerCase()
  if (!EMAIL_RE.test(email)) throw new ApiError('Enter a valid email address.', 'invalid_email')

  const now = Date.now()
  const limits = readRateLimit()
  const recent = (limits[email] ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  if (recent.length >= RATE_MAX) {
    const wait = Math.ceil((RATE_WINDOW_MS - (now - recent[0])) / 1000)
    throw new ApiError(`Too many codes requested. Try again in ${Math.floor(wait / 60) + 1} minutes.`, 'rate_limited')
  }
  limits[email] = [...recent, now]
  writeRateLimit(limits)

  const code = String(Math.floor(100000 + Math.random() * 900000))
  writeOtp({ email, code, expires_at: now + CODE_TTL_MS, attempts: 0 })
  await delay(120)
  // In a production build this is where the platform mail service delivers the code.
  return { email, demoCode: code, expiresInMinutes: CODE_TTL_MS / 60000 }
}

export async function verifyCode(rawEmail: string, rawCode: string): Promise<Profile> {
  const email = rawEmail.trim().toLowerCase()
  const code = rawCode.replace(/\s/g, '')
  const record = readOtp()

  if (!record || record.email !== email) {
    throw new ApiError('That code has expired. Send a new one.', 'otp_missing')
  }
  if (Date.now() > record.expires_at) {
    writeOtp(null)
    throw new ApiError('That code has expired. Send a new one.', 'otp_expired')
  }
  if (record.attempts >= 5) {
    throw new ApiError('Too many attempts. Request a new code.', 'otp_attempts')
  }
  if (record.code !== code) {
    writeOtp({ ...record, attempts: record.attempts + 1 })
    throw new ApiError('That code is not correct. Check the six digits and try again.', 'otp_invalid')
  }

  writeOtp(null)
  const profile = mutate((db) => {
    const existing = db.profiles.find((p) => p.email.toLowerCase() === email)
    if (existing) return { ...existing }

    const hasOwner = db.profiles.some((p) => p.role === 'owner')
    const created: Profile = {
      id: uid('usr'),
      email,
      display_name: displayNameFromEmail(email),
      avatar_url: null,
      bio: null,
      role: hasOwner ? 'buyer' : 'owner',
      status: 'active',
      default_address: null,
      preferred_currency: 'USD',
      created_at: nowIso(),
    }
    db.profiles.push(created)
    return created
  })

  writeSession({ user_id: profile.id })
  await delay(140)
  return profile
}

export function signOut() {
  writeSession(null)
}

export interface ProfilePatch {
  display_name?: string
  bio?: string | null
  default_address?: Address | null
  preferred_currency?: CurrencyCode | null
}

export async function updateProfile(patch: ProfilePatch): Promise<Profile> {
  const user = requireUser()
  if (patch.display_name !== undefined) {
    const name = patch.display_name.trim()
    if (name.length < 2 || name.length > 60) throw new ApiError('Display name must be 2–60 characters.', 'invalid')
  }
  if (patch.bio !== undefined && patch.bio && patch.bio.length > 300) {
    throw new ApiError('Bio must be 300 characters or fewer.', 'invalid')
  }
  const updated = mutate((db) => {
    const profile = db.profiles.find((p) => p.id === user.id)!
    Object.assign(profile, patch)
    if (patch.default_address !== undefined) profile.default_address = patch.default_address
    return { ...profile }
  })
  await delay(80)
  return updated
}

export async function getProfile(id: string): Promise<Profile | null> {
  return getDb().profiles.find((p) => p.id === id) ?? null
}
