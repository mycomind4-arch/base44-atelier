export function hexToChannels(hex: string): string {
  const clean = hex.replace('#', '').trim()
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const int = Number.parseInt(full, 16)
  if (!Number.isFinite(int) || full.length !== 6) return '169 114 47'
  return `${(int >> 16) & 255} ${(int >> 8) & 255} ${int & 255}`
}

export function isHex(value: string): boolean {
  return /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim())
}

export function relativeLuminance(hex: string): number {
  const channels = hexToChannels(hex).split(' ').map(Number)
  const [r, g, b] = channels.map((value) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const light = Math.max(la, lb)
  const dark = Math.min(la, lb)
  return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100
}

/** Picks cream or ink for text sitting on the accent colour. */
export function readableInkOn(hex: string): '#FFF9EF' | '#171410' {
  return contrastRatio(hex, '#FFF9EF') >= contrastRatio(hex, '#171410') ? '#FFF9EF' : '#171410'
}

export function applyAccent(accent: string, accentDark: string) {
  const root = document.documentElement
  root.style.setProperty('--accent-light', hexToChannels(accent))
  root.style.setProperty('--accent-dark', hexToChannels(accentDark))
  const lightInk = hexToChannels(readableInkOn(accent))
  const darkInk = hexToChannels(readableInkOn(accentDark))
  root.style.setProperty('--accent-ink-light', lightInk)
  root.style.setProperty('--accent-ink-dark', darkInk)
}

export const ACCENT_PRESETS = [
  { name: 'Brass', light: '#A9722F', dark: '#C99455' },
  { name: 'Oxblood', light: '#8C3B32', dark: '#C97A6F' },
  { name: 'Forest', light: '#2E3A2F', dark: '#9FB39A' },
  { name: 'Slate blue', light: '#41546B', dark: '#93A9C4' },
] as const
