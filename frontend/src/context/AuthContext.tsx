import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { ApiUser } from '@/lib/api-types'
import { initializeFirebaseAuth, signOutFirebase } from '@/lib/firebase'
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
  initError: string | null
  retryInitialization: () => void
  dismissInitError: () => void
  login: (input: LoginInput, remember: boolean) => Promise<ApiUser>
  firebaseLogin: (
    idToken: string,
    portal: 'staff' | 'admin',
    remember?: boolean,
  ) => Promise<ApiUser>
  register: (input: RegisterInput) => Promise<ApiUser>
  setUserProfile: (user: ApiUser) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(() => getStoredSession())
  const [initializing, setInitializing] = useState(true)
  const [initError, setInitError] = useState<string | null>(null)
  const [initAttempt, setInitAttempt] = useState(0)

  // Run genuine startup initialization once on app load (and on explicit retry):
  // 1) Resolve Firebase Auth initial state (if configured)
  // 2) Verify backend API + database readiness via /api/health
  // 3) Re-validate any stored CampusFix JWT against /api/auth/me
  useEffect(() => {
    let cancelled = false

    const stored = getStoredSession()

    const validateSession = stored
      ? api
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
              return
            }
            throw error
          })
      : Promise.resolve()

    Promise.all([initializeFirebaseAuth(), api.checkHealth(), validateSession])
      .then(() => {
        if (cancelled) return
        setInitError(null)
        setInitializing(false)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        const message =
          error instanceof ApiError
            ? error.message
            : error instanceof Error && error.message.trim().length > 0
              ? error.message
              : 'Unable to connect to CampusFix services. Check your connection and try again.'
        setInitError(message)
      })

    return () => {
      cancelled = true
    }
  }, [initAttempt])

  const retryInitialization = useCallback(() => {
    setInitializing(true)
    setInitError(null)
    setInitAttempt((attempt) => attempt + 1)
  }, [])

  const dismissInitError = useCallback(() => {
    setInitError(null)
    setInitializing(false)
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

  const setUserProfile = useCallback((user: ApiUser) => {
    updateStoredUser(user)
    setSession((prev) => (prev ? { ...prev, user } : null))
  }, [])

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
        initError,
        retryInitialization,
        dismissInitError,
        login,
        firebaseLogin,
        register,
        setUserProfile,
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
