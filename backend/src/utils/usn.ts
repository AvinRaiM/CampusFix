/**
 * Student USN helpers.
 *
 * USNs are stored and compared in a canonical form: trimmed and uppercase.
 * The pattern is intentionally permissive (letters and digits, 6–20 chars)
 * because USN layouts vary between institutions, while the example
 * "4AL23CS000" still fits.
 */
const USN_PATTERN = /^[A-Z0-9]{6,20}$/

export function normalizeUsn(value: string): string {
  return value.trim().toUpperCase()
}

export function isValidUsn(value: string): boolean {
  return USN_PATTERN.test(normalizeUsn(value))
}

export { USN_PATTERN }
