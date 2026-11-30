import axios, { AxiosError } from 'axios'
import { queryClient } from '@/lib/query-client'

// Единая ошибка API: message бывает строкой ИЛИ массивом строк (валидация)
export class ApiError extends Error {
  readonly status: number
  readonly messages: string[]
  readonly retryAfter?: number

  constructor(status: number, messages: string[], retryAfter?: number) {
    super(messages.join('; ') || `HTTP ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.messages = messages
    this.retryAfter = retryAfter
  }
}

export const api = axios.create({
  // Vite dev and Vercel both proxy /v1 to the backend. Keeping browser
  // requests same-origin is required for the HttpOnly admin_session cookie.
  baseURL: '/v1',
  withCredentials: true,
  timeout: 15_000,
})

// ── Состояние сервиса (503): глобальный баннер ───────────────────────────
type Listener = (down: boolean) => void
const listeners = new Set<Listener>()
let serviceDown = false

function setServiceDown(down: boolean) {
  if (serviceDown === down) return
  serviceDown = down
  listeners.forEach((fn) => fn(down))
}

export function subscribeServiceStatus(fn: Listener) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getServiceStatus() {
  return serviceDown
}

// ── Интерцептор ошибок: 503 → баннер, 401 → сброс сессии, нормализация ───
api.interceptors.response.use(
  (response) => {
    if (serviceDown) setServiceDown(false)
    return response
  },
  (error) => {
    if (!(error instanceof AxiosError)) return Promise.reject(error)

    const status = error.response?.status
    if (status === 503) {
      setServiceDown(true)
    } else if (status !== undefined) {
      setServiceDown(false)
    }

    // 401 на любом защищённом эндпоинте → сессии больше нет
    if (status === 401) {
      queryClient.setQueryData(['me'], null)
    }

    const raw = (error.response?.data as { message?: unknown } | undefined)
      ?.message
    const messages = Array.isArray(raw)
      ? raw.map(String)
      : raw
        ? [String(raw)]
        : []
    const retryAfterRaw = Number(error.response?.headers?.['retry-after'])
    const retryAfter = Number.isFinite(retryAfterRaw) && retryAfterRaw > 0
      ? retryAfterRaw
      : undefined

    return Promise.reject(
      new ApiError(status ?? 0, messages, retryAfter),
    )
  },
)
