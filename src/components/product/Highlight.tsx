import type { ReactNode } from 'react'

/** Wraps query matches in an accent-tinted mark. */
export function Highlight({ text, query }: { text: string; query?: string }): ReactNode {
  const terms = (query ?? '')
    .trim()
    .split(/\s+/)
    .filter((term) => term.length >= 2)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!terms.length) return text
  const pattern = new RegExp(`(${terms.join('|')})`, 'gi')
  const parts = text.split(pattern)
  return (
    <>
      {parts.map((part, index) =>
        pattern.test(part) && part.length > 1 ? (
          <mark key={index} className="rounded-sm bg-accent/15 px-0.5 text-ink">{part}</mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  )
}

/** One-line description snippet around the first match. */
export function snippet(text: string, query?: string, length = 130): string {
  const term = (query ?? '').trim().split(/\s+/)[0]
  if (!term) return text.slice(0, length) + (text.length > length ? '…' : '')
  const index = text.toLowerCase().indexOf(term.toLowerCase())
  if (index < 0) return text.slice(0, length) + (text.length > length ? '…' : '')
  const start = Math.max(0, index - 40)
  const end = Math.min(text.length, start + length)
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`
}
