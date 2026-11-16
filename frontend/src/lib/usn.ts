/**
 * Student USN helpers shared by the registration and login forms.
 * The same canonical form is enforced by the backend.
 */
export const USN_PATTERN = /^[A-Z0-9]{6,20}$/

export function normalizeUsn(value: string): string {
  return value.trim().toUpperCase()
}

export function isValidUsn(value: string): boolean {
  return USN_PATTERN.test(normalizeUsn(value))
}
