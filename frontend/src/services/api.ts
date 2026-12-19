import type {
  ApiUser,
  CommentDto,
  DashboardDto,
  IssueCategory,
  IssueDetailDto,
  IssueDto,
  IssueEventDto,
  IssueStatus,
  NotificationDto,
  NotificationListDto,
  PaginationMeta,
  Priority,
  TeamDto,
  UiRole,
  UserDto,
} from '@/lib/api-types'

/**
 * Reusable CampusFix API client.
 *
 * The backend wraps every success response in `{ data, meta? }` and every
 * failure in `{ error: { code, message, details } }`. This module normalises
 * both envelopes and attaches the Bearer token to authenticated requests.
 */

const configuredBaseUrl = import.meta.env.VITE_API_URL?.trim()

export const API_BASE_URL = (
  configuredBaseUrl && configuredBaseUrl.length > 0
    ? configuredBaseUrl
    : 'http://localhost:4000/api'
).replace(/\/+$/, '')

const SESSION_KEY = 'campusfix.auth.session'
export const SESSION_EXPIRED_EVENT = 'campusfix:session-expired'
export const NOTIFICATIONS_UPDATED_EVENT = 'campusfix:notifications-updated'

function emitNotificationsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT))
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export type AuthResult = {
  user: ApiUser
  token: string
}

export type LoginInput = {
  /** Student USN or staff/admin email. */
  identifier: string
  password: string
}

export type RegisterInput = {
  usn: string
  /** Optional student email used for complaint confirmations. */
  email?: string
  password: string
}

export type FirebaseLoginInput = {
  idToken: string
  portal: 'staff' | 'admin'
}

export type CreateIssueInput = {
  title: string
  description: string
  category: IssueCategory
  priority: Priority
  building: string
  roomNumber?: string
  dueAt?: string
}

export type ListIssuesParams = {
  status?: IssueStatus
  priority?: Priority
  category?: IssueCategory
  building?: string
  q?: string
  sort?: 'newest' | 'oldest' | 'priority' | 'due'
  page?: number
  limit?: number
  teamId?: string
  reportedById?: string
  assignedToMe?: boolean
}

export type UpdateIssueInput = {
  title?: string
  description?: string
  category?: IssueCategory
  priority?: Priority
  status?: IssueStatus
  building?: string
  roomNumber?: string | null
  dueAt?: string | null
}

export type AssignIssueInput = {
  teamId: string
  staffId?: string | null
  note?: string
  dueAt?: string | null
}

export type AddCommentInput = {
  body: string
  isInternal?: boolean
}

export type ListUsersParams = {
  role?: UiRole
  teamId?: string
  isActive?: boolean
  q?: string
  page?: number
  limit?: number
}

export type CreateUserInput = {
  fullName: string
  email: string
  password: string
  role: UiRole
  teamId?: string | null
}

export type UpdateUserInput = {
  fullName?: string
  role?: UiRole
  teamId?: string | null
  isActive?: boolean
  password?: string
}

type StoredSession = {
  token: string
  user: ApiUser
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  formData?: FormData
  auth?: boolean
  signal?: AbortSignal
}

type ApiEnvelope<T> = {
  data: T
  meta?: PaginationMeta
}

type ErrorEnvelope = {
  error?: {
    code?: unknown
    message?: unknown
    details?: unknown
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readStoredSession(): StoredSession | null {
  if (typeof window === 'undefined') return null

  for (const storage of [window.sessionStorage, window.localStorage]) {
    let raw: string | null = null

    try {
      raw = storage.getItem(SESSION_KEY)
    } catch {
      continue
    }

    if (!raw) continue

    try {
      const parsed: unknown = JSON.parse(raw)
      if (
        isRecord(parsed) &&
        typeof parsed.token === 'string' &&
        parsed.token.length > 0 &&
        isRecord(parsed.user)
      ) {
        return parsed as StoredSession
      }
    } catch {
      // Corrupt storage is treated as no session.
    }
  }

  return null
}

/**
 * Turn a backend-relative upload path (`/uploads/photo.jpg`) into an absolute
 * URL. `API_BASE_URL` ends in `/api`, while uploaded files are served from the
 * server origin, so the API suffix is stripped here.
 */
export function resolveAssetUrl(
  path: string | null | undefined,
): string | null {
  if (!path) return null
  if (/^(https?:)?\/\//i.test(path)) return path
  if (path.startsWith('data:') || path.startsWith('blob:')) return path

  const origin = API_BASE_URL.replace(/\/api$/, '')
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`
}

export function getStoredSession(): StoredSession | null {
  return readStoredSession()
}

export function getStoredToken(): string | null {
  return readStoredSession()?.token ?? null
}

export function saveSession(session: StoredSession, remember: boolean): void {
  if (typeof window === 'undefined') return

  const target = remember ? window.localStorage : window.sessionStorage
  const other = remember ? window.sessionStorage : window.localStorage
  const serialised = JSON.stringify(session)

  try {
    target.setItem(SESSION_KEY, serialised)
    other.removeItem(SESSION_KEY)
  } catch {
    // Storage can be unavailable in private browsing modes. The in-memory
    // session still works for the lifetime of the tab.
  }
}

export function clearStoredSession(): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // Nothing else to clean up.
  }
}

function notifySessionExpired(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
}

/** Prefer per-field validation messages over the generic envelope sentence. */
function fieldMessages(details: unknown): string | null {
  if (!Array.isArray(details)) return null

  const messages: string[] = []

  for (const item of details) {
    if (!isRecord(item) || typeof item.message !== 'string') continue
    const message = item.message.trim()
    if (message) messages.push(message)
  }

  return messages.length > 0 ? messages.join(' ') : null
}

/**
 * Keep the cached profile in step with `/auth/me` without changing whether the
 * session lives in localStorage ("Remember me") or sessionStorage.
 */
export function updateStoredUser(user: ApiUser): void {
  if (typeof window === 'undefined') return

  const current = readStoredSession()
  if (!current) return

  let remembered = false

  try {
    remembered = window.localStorage.getItem(SESSION_KEY) !== null
  } catch {
    remembered = false
  }

  saveSession({ token: current.token, user }, remembered)
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiEnvelope<T>> {
  const { method = 'GET', body, formData, auth = true, signal } = options
  const headers = new Headers({ Accept: 'application/json' })
  const token = auth ? getStoredToken() : null

  if (token) headers.set('Authorization', `Bearer ${token}`)

  let payload: BodyInit | undefined

  if (formData) {
    payload = formData
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
    payload = JSON.stringify(body)
  }

  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: payload,
      signal,
    })
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') {
      throw new ApiError(
        0,
        'TIMEOUT',
        'Connecting to the CampusFix API timed out. Please try again.',
      )
    }
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the CampusFix API. Check your connection and try again.',
    )
  }

  const text = await response.text()
  let parsed: unknown = null

  if (text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = null
    }
  }

  if (!response.ok) {
    const errorPayload =
      isRecord(parsed) && isRecord((parsed as ErrorEnvelope).error)
        ? ((parsed as ErrorEnvelope).error as Record<string, unknown>)
        : null

    const code =
      typeof errorPayload?.code === 'string'
        ? errorPayload.code
        : `HTTP_${response.status}`
    const message =
      fieldMessages(errorPayload?.details) ??
      (typeof errorPayload?.message === 'string'
        ? errorPayload.message
        : `Request failed with status ${response.status}`)

    if (response.status === 401 && token) {
      clearStoredSession()
      notifySessionExpired()
    }

    throw new ApiError(
      response.status,
      code,
      message,
      errorPayload?.details,
    )
  }

  if (!isRecord(parsed) || !('data' in parsed)) {
    throw new ApiError(
      response.status,
      'INVALID_RESPONSE',
      'The server returned an unexpected response.',
    )
  }

  return {
    data: parsed.data as T,
    meta: parsed.meta as PaginationMeta | undefined,
  }
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    search.set(key, String(value))
  }

  const query = search.toString()
  return query ? `?${query}` : ''
}

export const api = {
  async checkHealth(): Promise<{
    status: string
    service: string
    time: string
    uptimeSeconds: number
  }> {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 10000)

    try {
      const response = await request<{
        status: string
        service: string
        time: string
        uptimeSeconds: number
      }>('/health', {
        auth: false,
        signal: controller.signal,
      })
      return response.data
    } finally {
      window.clearTimeout(timeout)
    }
  },

  async login(input: LoginInput): Promise<AuthResult> {
    const response = await request<AuthResult>('/auth/login', {
      method: 'POST',
      body: input,
      auth: false,
    })
    return response.data
  },

  async register(input: RegisterInput): Promise<AuthResult> {
    const response = await request<AuthResult>('/auth/register', {
      method: 'POST',
      body: input,
      auth: false,
    })
    return response.data
  },

  /**
   * Exchanges a Firebase ID token for the normal CampusFix JWT. The backend
   * verifies the token, maps the email to a database account and enforces the
   * portal role; no role is accepted from the browser.
   */
  async firebaseLogin(input: FirebaseLoginInput): Promise<AuthResult> {
    const response = await request<AuthResult>('/auth/firebase', {
      method: 'POST',
      body: input,
      auth: false,
    })
    return response.data
  },

  async getMe(): Promise<ApiUser> {
    const response = await request<ApiUser>('/auth/me')
    return response.data
  },

  async listIssues(params: ListIssuesParams = {}): Promise<{
    items: IssueDto[]
    meta: PaginationMeta
  }> {
    const query = buildQuery({
      status: params.status,
      priority: params.priority,
      category: params.category,
      building: params.building,
      q: params.q,
      sort: params.sort,
      page: params.page,
      limit: params.limit,
      teamId: params.teamId,
      reportedById: params.reportedById,
      assignedToMe:
        params.assignedToMe === undefined ? undefined : String(params.assignedToMe),
    })

    const response = await request<IssueDto[]>(`/issues${query}`)
    const items = response.data

    return {
      items,
      meta: response.meta ?? {
        page: params.page ?? 1,
        limit: params.limit ?? items.length,
        total: items.length,
        totalPages: 1,
      },
    }
  },

  async createIssue(
    input: CreateIssueInput,
    photo?: File | null,
  ): Promise<IssueDetailDto> {
    if (photo) {
      const formData = new FormData()
      formData.append('title', input.title)
      formData.append('description', input.description)
      formData.append('category', input.category)
      formData.append('priority', input.priority)
      formData.append('building', input.building)

      if (input.roomNumber) formData.append('roomNumber', input.roomNumber)
      if (input.dueAt) formData.append('dueAt', input.dueAt)

      formData.append('photo', photo)

      const response = await request<IssueDetailDto>('/issues', {
        method: 'POST',
        formData,
      })
      return response.data
    }

    const response = await request<IssueDetailDto>('/issues', {
      method: 'POST',
      body: input,
    })
    return response.data
  },

  async trackIssue(code: string): Promise<IssueDetailDto> {
    const response = await request<IssueDetailDto>(
      `/issues/track/${encodeURIComponent(code)}`,
    )
    return response.data
  },

  async getIssueHistory(idOrCode: string): Promise<IssueEventDto[]> {
    const response = await request<IssueEventDto[]>(
      `/issues/${encodeURIComponent(idOrCode)}/history`,
    )
    return response.data
  },

  async getIssue(idOrCode: string): Promise<IssueDetailDto> {
    const response = await request<IssueDetailDto>(
      `/issues/${encodeURIComponent(idOrCode)}`,
    )
    return response.data
  },

  async listComments(idOrCode: string): Promise<CommentDto[]> {
    const response = await request<CommentDto[]>(
      `/issues/${encodeURIComponent(idOrCode)}/comments`,
    )
    return response.data
  },

  async addComment(
    idOrCode: string,
    input: AddCommentInput,
  ): Promise<CommentDto> {
    const response = await request<CommentDto>(
      `/issues/${encodeURIComponent(idOrCode)}/comments`,
      { method: 'POST', body: input },
    )
    return response.data
  },

  async assignIssue(
    idOrCode: string,
    input: AssignIssueInput,
  ): Promise<IssueDetailDto> {
    const response = await request<IssueDetailDto>(
      `/issues/${encodeURIComponent(idOrCode)}/assign`,
      { method: 'POST', body: input },
    )
    return response.data
  },

  async updateIssue(
    idOrCode: string,
    input: UpdateIssueInput,
    resolutionPhoto?: File | null,
  ): Promise<IssueDetailDto> {
    if (resolutionPhoto) {
      const formData = new FormData()
      if (input.title !== undefined) formData.append('title', input.title)
      if (input.description !== undefined) formData.append('description', input.description)
      if (input.category !== undefined) formData.append('category', input.category)
      if (input.priority !== undefined) formData.append('priority', input.priority)
      if (input.status !== undefined) formData.append('status', input.status)
      if (input.building !== undefined) formData.append('building', input.building)
      if (input.roomNumber !== undefined && input.roomNumber !== null) {
        formData.append('roomNumber', input.roomNumber)
      }
      if (input.dueAt !== undefined && input.dueAt !== null) {
        formData.append('dueAt', input.dueAt)
      }
      formData.append('photo', resolutionPhoto)

      const response = await request<IssueDetailDto>(
        `/issues/${encodeURIComponent(idOrCode)}`,
        { method: 'PATCH', formData },
      )
      emitNotificationsUpdated()
      return response.data
    }

    const response = await request<IssueDetailDto>(
      `/issues/${encodeURIComponent(idOrCode)}`,
      { method: 'PATCH', body: input },
    )
    emitNotificationsUpdated()
    return response.data
  },

  async verifyResolution(
    idOrCode: string,
    input: { decision: 'FIXED' | 'NOT_FIXED'; reason?: string },
  ): Promise<IssueDetailDto> {
    const response = await request<IssueDetailDto>(
      `/issues/${encodeURIComponent(idOrCode)}/verify`,
      { method: 'POST', body: input },
    )
    emitNotificationsUpdated()
    return response.data
  },

  async listNotifications(): Promise<NotificationListDto> {
    const response = await request<NotificationListDto>('/notifications')
    return response.data
  },

  async markNotificationRead(id: string): Promise<NotificationDto> {
    const response = await request<NotificationDto>(
      `/notifications/${encodeURIComponent(id)}/read`,
      { method: 'PATCH' },
    )
    emitNotificationsUpdated()
    return response.data
  },

  async markAllNotificationsRead(): Promise<{ updatedCount: number }> {
    const response = await request<{ updatedCount: number }>(
      '/notifications/read-all',
      { method: 'PATCH' },
    )
    emitNotificationsUpdated()
    return response.data
  },

  async getDashboard(): Promise<DashboardDto> {
    const response = await request<DashboardDto>('/dashboard')
    return response.data
  },

  async listUsers(params: ListUsersParams = {}): Promise<{
    items: UserDto[]
    meta: PaginationMeta
  }> {
    const query = buildQuery({
      role: params.role,
      teamId: params.teamId,
      isActive:
        params.isActive === undefined ? undefined : String(params.isActive),
      q: params.q,
      page: params.page,
      limit: params.limit,
    })

    const response = await request<UserDto[]>(`/users${query}`)
    const items = response.data

    return {
      items,
      meta: response.meta ?? {
        page: params.page ?? 1,
        limit: params.limit ?? items.length,
        total: items.length,
        totalPages: 1,
      },
    }
  },

  async createUser(input: CreateUserInput): Promise<UserDto> {
    const response = await request<UserDto>('/users', {
      method: 'POST',
      body: input,
    })
    return response.data
  },

  async updateUser(id: string, input: UpdateUserInput): Promise<UserDto> {
    const response = await request<UserDto>(`/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: input,
    })
    return response.data
  },

  async deleteUser(id: string): Promise<void> {
    await request<{ id: string }>(`/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  },

  async listTeams(): Promise<TeamDto[]> {
    const response = await request<TeamDto[]>('/teams')
    return response.data
  },

  async createTeam(input: {
    name: string
    shortName: string
    capacity?: number
  }): Promise<TeamDto> {
    const response = await request<TeamDto>('/teams', {
      method: 'POST',
      body: input,
    })
    return response.data
  },

  async updateTeam(
    id: string,
    input: {
      name?: string
      shortName?: string
      capacity?: number
      isActive?: boolean
    },
  ): Promise<TeamDto> {
    const response = await request<TeamDto>(`/teams/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: input,
    })
    return response.data
  },

  async updateProfile(input: {
    fullName?: string | null
    email?: string | null
  }): Promise<ApiUser> {
    const response = await request<ApiUser>('/auth/me', {
      method: 'PATCH',
      body: input,
    })
    return response.data
  },

  async changePassword(input: {
    currentPassword: string
    newPassword: string
  }): Promise<{ message: string }> {
    const response = await request<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: input,
    })
    return response.data
  },

  async claimIssue(idOrCode: string): Promise<IssueDetailDto> {
    const response = await request<IssueDetailDto>(
      `/issues/${encodeURIComponent(idOrCode)}/claim`,
      { method: 'POST' },
    )
    emitNotificationsUpdated()
    return response.data
  },
}
