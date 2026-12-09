import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { ApiUser } from '@/lib/api-types'
import { signOutFirebase } from '@/lib/firebase'
import {
  ApiError,
  SESSION_EXPIRED_EVENT,
  api,
  clearStoredSession,
  getStoredSession,
  saveSession,
  updateStoredUser,
} from '@/services/api'
import type { LoginInput, RegisterInput } from '@/services/api'

type AuthContextValue = {
  user: ApiUser | null
  isAuthenticated: boolean
  initializing: boolean
  login: (input: LoginInput, remember: boolean) => Promise<ApiUser>
  firebaseLogin: (
    idToken: string,
    portal: 'staff' | 'admin',
    remember?: boolean,
  ) => Promise<ApiUser>
  register: (input: RegisterInput) => Promise<ApiUser>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(() => getStoredSession())
  const [initializing, setInitializing] = useState(
    () => getStoredSession()?.token != null,
  )

  // Re-validate a stored token on load. The backend re-reads the user from the
  // database on every request, so a deactivated account loses access even if
  // its old token is still in storage.
  useEffect(() => {
    const stored = getStoredSession()

    if (!stored) {
      return
    }

    let cancelled = false

    api
      .getMe()
      .then((user) => {
        if (cancelled) return
        updateStoredUser(user)
        setSession({ token: stored.token, user })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        if (error instanceof ApiError && error.status === 401) {
          clearStoredSession()
          setSession(null)
        }
        // Network failures keep the cached session so a temporary backend
        // outage does not sign the user out.
      })
      .finally(() => {
        if (!cancelled) setInitializing(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  // The API client clears storage and emits this event whenever an
  // authenticated request comes back 401.
  useEffect(() => {
    const handleExpired = () => setSession(null)
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired)
  }, [])

  const login = useCallback(
    async (input: LoginInput, remember: boolean): Promise<ApiUser> => {
      const result = await api.login(input)
      saveSession(result, remember)
      setSession(result)
      return result.user
    },
    [],
  )

  const register = useCallback(
    async (input: RegisterInput): Promise<ApiUser> => {
      const result = await api.register(input)
      // A fresh registration is a full sign-in; remember it for convenience.
      saveSession(result, true)
      setSession(result)
      return result.user
    },
    [],
  )

  const firebaseLogin = useCallback(
    async (
      idToken: string,
      portal: 'staff' | 'admin',
      remember = true,
    ): Promise<ApiUser> => {
      const result = await api.firebaseLogin({ idToken, portal })
      saveSession(result, remember)
      setSession(result)
      return result.user
    },
    [],
  )

  const logout = useCallback(() => {
    // End both sessions: the CampusFix JWT and the Firebase web session. The
    // Firebase call is best-effort so logout always works offline.
    void signOutFirebase()
    clearStoredSession()
    setSession(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        isAuthenticated: Boolean(session),
        initializing,
        login,
        firebaseLogin,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }

  return context
}
