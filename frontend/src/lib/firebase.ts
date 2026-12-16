import { getApp, getApps, initializeApp } from 'firebase/app'
import type { FirebaseApp } from 'firebase/app'
import {
  GoogleAuthProvider,
  getAuth,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import type { Auth } from 'firebase/auth'

/**
 * Firebase client configuration.
 *
 * Only public web config belongs here. The Admin SDK service account stays on
 * the backend. When the environment values are absent, the portal pages show a
 * configuration notice instead of crashing the whole app.
 */

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as
    | string
    | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as
    | string
    | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as
    | string
    | undefined,
}

const requiredValues = [
  firebaseConfig.apiKey,
  firebaseConfig.authDomain,
  firebaseConfig.projectId,
  firebaseConfig.appId,
]

export const isFirebaseConfigured = requiredValues.every(
  (value) => typeof value === 'string' && value.trim().length > 0,
)

let firebaseApp: FirebaseApp | null = null
let firebaseAuth: Auth | null = null

export function getFirebaseAuth(): Auth {
  if (!isFirebaseConfigured) {
    throw new Error(
      'Firebase is not configured. Add the VITE_FIREBASE_* values to frontend/.env and restart the dev server.',
    )
  }

  if (!firebaseApp) {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
  }

  if (!firebaseAuth) {
    firebaseAuth = getAuth(firebaseApp)
  }

  return firebaseAuth
}

/**
 * Waits for Firebase Auth to finish resolving its persisted session on startup.
 * No-ops cleanly when Firebase web env vars are not configured.
 */
export async function initializeFirebaseAuth(): Promise<void> {
  if (!isFirebaseConfigured) return

  const auth = getFirebaseAuth()
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady()
  }
}

const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function firebaseErrorCode(error: unknown): string | null {
  return isRecord(error) && typeof error.code === 'string' ? error.code : null
}

/** Maps Firebase client errors to the clear portal messages requested. */
export function firebaseErrorMessage(error: unknown): string {
  const code = firebaseErrorCode(error)

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.'
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact the CampusFix administrator.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return 'Google sign-in was cancelled.'
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Allow pop-ups and try again.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.'
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled. Contact the CampusFix administrator.'
    case 'auth/requires-recent-login':
      return 'Please sign in again before making this change.'
    case 'auth/expired-action-code':
    case 'auth/invalid-action-code':
      return 'This link has expired or was already used. Request a new password reset email.'
    default:
      return 'Unable to complete sign-in right now. Please try again.'
  }
}

/** Opens the Google popup and returns a fresh Firebase ID token. */
export async function signInWithGoogle(): Promise<string> {
  const credential = await signInWithPopup(getFirebaseAuth(), googleProvider)
  return credential.user.getIdToken()
}

/** Email/password sign-in, returning a fresh Firebase ID token. */
export async function signInWithEmail(
  email: string,
  password: string,
): Promise<string> {
  const credential = await signInWithEmailAndPassword(
    getFirebaseAuth(),
    email,
    password,
  )
  return credential.user.getIdToken()
}

/** Sends Firebase's secure password reset email. */
export async function sendFirebasePasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getFirebaseAuth(), email)
}

/** Clears the Firebase session; safe to call when Firebase is unconfigured. */
export async function signOutFirebase(): Promise<void> {
  if (!isFirebaseConfigured) return

  try {
    await signOut(getFirebaseAuth())
  } catch {
    // The CampusFix JWT is cleared by AuthContext regardless.
  }
}
