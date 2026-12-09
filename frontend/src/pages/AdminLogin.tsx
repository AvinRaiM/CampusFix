import PortalLoginForm from '@/components/PortalLoginForm'

export default function AdminLogin() {
  return (
    <PortalLoginForm
      portal="admin"
      eyebrow="Administrator sign in"
      title="Admin Portal"
      description="Sign in with your authorized administrator email and password, or continue with Google. Only administrator accounts approved by CampusFix can access the admin console."
    />
  )
}
