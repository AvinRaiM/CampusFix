import { createInterface } from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import { prisma } from '../config/database'
import { hashPassword } from '../lib/password'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type MutableStdin = NodeJS.ReadStream & {
  _writeToOutput?: (chunk: string) => void
}

/**
 * Prompt for a value. When stdout is a TTY, password/secret prompts can be
 * masked so the typed characters are not echoed. Falls back to normal input in
 * non-interactive environments.
 */
async function prompt(
  question: string,
  options: { secret?: boolean } = {},
): Promise<string> {
  const secret = options.secret === true
  const rl = createInterface({ input, output, terminal: output.isTTY })
  const mutableStdin = input as MutableStdin
  const originalWrite = mutableStdin._writeToOutput

  if (secret && output.isTTY && typeof originalWrite === 'function') {
    mutableStdin._writeToOutput = (chunk: string) => {
      if (chunk.includes('\n') || chunk.includes('\r') || chunk === '\u0004') {
        originalWrite.call(mutableStdin, chunk)
        return
      }
      // Mask typed characters without revealing the secret length in output.
      output.write('*')
    }
  }

  try {
    const answer = await rl.question(question)
    return answer
  } finally {
    if (secret && typeof originalWrite === 'function') {
      mutableStdin._writeToOutput = originalWrite
    }
    rl.close()
  }
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase()
}

function validateEmail(value: string): string | null {
  if (!value) return 'Administrator email is required.'
  if (value.length < 3 || value.length > 254) {
    return 'Email must be between 3 and 254 characters.'
  }
  if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email address.'
  return null
}

function validateFullName(value: string): string | null {
  const trimmed = value.trim()
  if (trimmed.length < 2) return 'Full name must be at least 2 characters.'
  if (trimmed.length > 120) return 'Full name must be at most 120 characters.'
  return null
}

function validatePassword(value: string): string | null {
  // bcrypt uses the first 72 bytes; keep the same limit as the application.
  if (value.length < 8) return 'Password must be at least 8 characters.'
  if (value.length > 72) return 'Password must be at most 72 characters.'
  return null
}

async function main(): Promise<void> {
  const existingAdmins = await prisma.user.count({ where: { role: 'ADMIN' } })

  if (existingAdmins > 0) {
    console.error(
      'Initial administrator provisioning refused: an administrator account already exists.',
    )
    console.error(
      'Use an existing administrator account and the Admin Dashboard/API to manage staff accounts.',
    )
    process.exitCode = 1
    return
  }

  console.log('CampusFix initial administrator provisioning')
  console.log(
    'This one-time command creates the first ADMIN account only when none exists.',
  )
  console.log('Credentials are not logged. Password input is masked on supported terminals.')
  console.log('')

  const fullNameInput = await prompt('Administrator full name: ')
  const emailInput = await prompt('Administrator email: ')
  const passwordInput = await prompt('Administrator password: ', { secret: true })
  const confirmPasswordInput = await prompt('Confirm password: ', { secret: true })

  if (output.isTTY) output.write('\n')

  const fullName = fullNameInput.trim()
  const email = normalizeEmail(emailInput)

  const emailError = validateEmail(email)
  if (emailError) throw new Error(emailError)

  const nameError = validateFullName(fullName)
  if (nameError) throw new Error(nameError)

  const passwordError = validatePassword(passwordInput)
  if (passwordError) throw new Error(passwordError)

  if (passwordInput !== confirmPasswordInput) {
    throw new Error('Passwords do not match.')
  }

  // Re-check immediately before create to reduce race-window risk.
  const adminsNow = await prisma.user.count({ where: { role: 'ADMIN' } })
  if (adminsNow > 0) {
    throw new Error(
      'Initial administrator provisioning refused: an administrator account already exists.',
    )
  }

  const existingEmail = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  })
  if (existingEmail) {
    throw new Error(
      'An account with this email already exists. Use a different email or the existing account.',
    )
  }

  const passwordHash = await hashPassword(passwordInput)

  await prisma.user.create({
    data: {
      email,
      fullName,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
      teamId: null,
      usn: null,
    },
    select: { id: true },
  })

  console.log('Initial administrator account created successfully.')
  console.log('You can now sign in with this email and password from the CampusFix login page.')
}

main()
  .catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : 'Administrator provisioning failed.'
    // Never print raw error objects that might contain sensitive context.
    console.error(`Provisioning failed: ${message}`)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
