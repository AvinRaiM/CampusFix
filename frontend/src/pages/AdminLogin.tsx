import PortalLoginForm from '@/components/PortalLoginForm'

export default function AdminLogin() {
  return (
    <PortalLoginForm
      portal="admin"
      eyebrow="Administrator console"
      title="Welcome, Administrator."
      description="Sign in to manage your campus maintenance workspace."
    />
  )
}
