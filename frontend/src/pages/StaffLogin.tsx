import PortalLoginForm from '@/components/PortalLoginForm'

export default function StaffLogin() {
  return (
    <PortalLoginForm
      portal="staff"
      eyebrow="Maintenance staff sign in"
      title="Staff Portal"
      description="Sign in with your authorized staff email and password, or continue with Google. Only accounts approved by the CampusFix administrator can access the maintenance dashboard."
    />
  )
}
