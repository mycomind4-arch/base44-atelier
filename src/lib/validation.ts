export const emailValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())

export const required = (value: string, label: string) => (value.trim() ? null : `${label} is required.`)

export function validateShipping(values: Record<string, string>): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!values.name?.trim()) errors.name = 'Full name is required.'
  if (!emailValid(values.email ?? '')) errors.email = 'Enter a valid email address.'
  if (!values.line1?.trim()) errors.line1 = 'Address line 1 is required.'
  if (!values.city?.trim()) errors.city = 'City is required.'
  if (!values.region?.trim()) errors.region = 'State or region is required.'
  if (!values.postal?.trim()) errors.postal = 'Postal code is required.'
  if (!values.country?.trim()) errors.country = 'Country is required.'
  return errors
}

export function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(.{4})/g, '$1 ').trim()
}

export function luhnValid(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  if (digits.length < 13) return false
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i])
    if (double) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    double = !double
  }
  return sum % 10 === 0
}

export function validatePayment(values: { card: string; expiry: string; cvc: string; name: string }): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!luhnValid(values.card)) errors.card = 'Enter a valid card number, or use a demo card.'
  if (!/^\d{2}\s?\/\s?\d{2}$/.test(values.expiry.trim())) errors.expiry = 'Use MM / YY.'
  if (!/^\d{3,4}$/.test(values.cvc.trim())) errors.cvc = 'CVC is 3 or 4 digits.'
  if (!values.name.trim()) errors.name = 'Name on card is required.'
  return errors
}
