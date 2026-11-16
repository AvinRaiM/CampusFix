import type { UiRole } from '@/lib/api-types'

const roleHomes: Record<UiRole, string> = {
  student: '/student',
  staff: '/staff',
  admin: '/admin',
}

const roleLabels: Record<UiRole, string> = {
  student: 'Student',
  staff: 'Staff',
  admin: 'Administrator',
}

export function homeForRole(role: UiRole): string {
  return roleHomes[role]
}

export function roleLabel(role: UiRole): string {
  return roleLabels[role]
}
