import {
  cert,
  getApps,
  initializeApp,
  type App,
} from 'firebase-admin/app'
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { env } from '../config/env'

/**
 * Firebase Admin integration.
 *
 * The SDK is initialised lazily so a deployment without Firebase credentials
 * still boots normally. Identity is only used to prove who the caller is; the
 * database remains the source of truth for roles and account authorization.
 */

type ServiceAccount = {
  projectId: string
  clientEmail: string
  privateKey: string
}

let firebaseApp: App | null = null

function normalisePrivateKey(value: string): string {
  return value.includes('\\n') ? value.replace(/\\n/g, '\n') : value
}

function readJsonServiceAccount(): ServiceAccount | null {
  const raw = env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as {
      project_id?: unknown
      client_email?: unknown
      private_key?: unknown
    }

    if (
      typeof parsed.project_id === 'string' &&
      typeof parsed.client_email === 'string' &&
      typeof parsed.private_key === 'string'
    ) {
      return {
        projectId: parsed.project_id,
        clientEmail: parsed.client_email,
        privateKey: normalisePrivateKey(parsed.private_key),
      }
    }
  } catch {
    console.error(
      '[firebase] FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON; Firebase stays disabled.',
    )
  }

  return null
}

function readServiceAccount(): ServiceAccount | null {
  const fromJson = readJsonServiceAccount()
  if (fromJson) return fromJson

  const projectId = env.FIREBASE_PROJECT_ID?.trim()
  const clientEmail = env.FIREBASE_CLIENT_EMAIL?.trim()
  const privateKey = env.FIREBASE_PRIVATE_KEY

  if (projectId && clientEmail && privateKey) {
    return {
      projectId,
      clientEmail,
      privateKey: normalisePrivateKey(privateKey),
    }
  }

  return null
}

export function isFirebaseConfigured(): boolean {
  return readServiceAccount() !== null
}

function getFirebaseApp(): App {
  if (firebaseApp) return firebaseApp

  const existing = getApps()
  if (existing.length > 0) {
    firebaseApp = existing[0]
    return firebaseApp
  }

  const account = readServiceAccount()

  if (!account) {
    throw new Error(
      'Firebase Admin is not configured. Set FIREBASE_PROJECT_ID, ' +
        'FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY (or ' +
        'FIREBASE_SERVICE_ACCOUNT_JSON) on the backend.',
    )
  }

  firebaseApp = initializeApp({
    credential: cert({
      projectId: account.projectId,
      clientEmail: account.clientEmail,
      privateKey: account.privateKey,
    }),
    projectId: account.projectId,
  })

  return firebaseApp
}

/** Verifies an ID token and returns its decoded claims. */
export async function verifyFirebaseIdToken(
  idToken: string,
): Promise<DecodedIdToken> {
  // `true` rejects revoked tokens in addition to expired ones.
  return getAuth(getFirebaseApp()).verifyIdToken(idToken, true)
}

export type QueuedMail = {
  to: string | string[]
  subject: string
  html: string
  text: string
}

/**
 * Writes a document to the Firestore collection consumed by the official
 * Firebase "Trigger Email" extension. The extension performs the actual SMTP
 * delivery, so no mail credentials live in the frontend.
 */
export async function queueFirestoreMail(mail: QueuedMail): Promise<void> {
  const firestore = getFirestore(getFirebaseApp())

  await firestore.collection(env.FIREBASE_MAIL_COLLECTION).add({
    to: mail.to,
    from: env.EMAIL_FROM,
    ...(env.EMAIL_REPLY_TO ? { replyTo: env.EMAIL_REPLY_TO } : {}),
    message: {
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    },
    createdAt: FieldValue.serverTimestamp(),
  })
}

export type FirebasePasswordUserInput = {
  email: string
  password: string
  displayName?: string | null
}

/**
 * Creates the Firebase Authentication account that lets an invited staff or
 * admin member use email/password sign-in. An existing account is left as-is
 * so an administrator editing a user never resets their Firebase password.
 */
export async function provisionFirebasePasswordUser(
  input: FirebasePasswordUserInput,
): Promise<'created' | 'existing'> {
  const auth = getAuth(getFirebaseApp())

  try {
    await auth.getUserByEmail(input.email)
    return 'existing'
  } catch (error) {
    if ((error as { code?: string }).code !== 'auth/user-not-found') throw error
  }

  await auth.createUser({
    email: input.email,
    password: input.password,
    displayName: input.displayName ?? undefined,
    emailVerified: false,
  })

  return 'created'
}

/**
 * Best-effort removal of a staff member's Firebase Authentication identity
 * after their CampusFix account is deleted. Failures are non-fatal because
 * MySQL remains authoritative for portal access.
 */
export async function deleteFirebaseAuthUserByEmail(
  email: string,
): Promise<void> {
  try {
    const auth = getAuth(getFirebaseApp())
    const record = await auth.getUserByEmail(email)
    await auth.deleteUser(record.uid)
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === 'auth/user-not-found') return
    console.warn(
      '[firebase] Could not delete Firebase account for removed user:',
      code ?? 'unknown error',
    )
  }
}

/** Generates a secure Firebase password-reset link for invitation emails. */
export async function generateFirebasePasswordResetLink(
  email: string,
): Promise<string | null> {
  try {
    return await getAuth(getFirebaseApp()).generatePasswordResetLink(email)
  } catch (error) {
    console.warn(
      '[firebase] Could not generate a password-reset link for an invitation:',
      (error as { code?: string }).code ?? 'unknown error',
    )
    return null
  }
}

/**
 * Records which CampusFix database user a Firebase UID belongs to.
 *
 * The relational database remains authoritative for roles; this Firestore
 * mapping simply keeps the Firebase identity and the CampusFix account linked
 * for auditing and future custom-claim work. Failures are non-fatal.
 */
export async function rememberFirebaseIdentity(input: {
  uid: string
  email: string
  userId: string
  role: string
}): Promise<void> {
  try {
    const firestore = getFirestore(getFirebaseApp())
    await firestore.collection('campusfixUserMappings').doc(input.uid).set(
      {
        userId: input.userId,
        email: input.email,
        role: input.role,
        portalAuthorized: true,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
  } catch (error) {
    console.warn(
      '[firebase] Could not persist the Firebase UID mapping:',
      (error as { code?: string }).code ?? 'unknown error',
    )
  }
}

