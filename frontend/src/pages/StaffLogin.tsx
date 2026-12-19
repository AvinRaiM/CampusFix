import PortalLoginForm from '@/components/PortalLoginForm'

export default function StaffLogin() {
  return (
    <PortalLoginForm
      portal="staff"
      eyebrow="Maintenance staff portal"
      title="Welcome back, Staff."
      description="Sign in to manage maintenance requests and assignments."
    />
  )
}
