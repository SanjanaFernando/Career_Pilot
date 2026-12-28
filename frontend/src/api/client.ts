import axios from 'axios'
import { toast } from 'sonner'

export const TOKEN_KEY = 'careerpilot.token'

/**
 * API Gateway origin, e.g. https://careerpilot-gateway.onrender.com (set on Vercel).
 * Empty = same origin: requests go to /api and are proxied by Vite (dev) or nginx (Docker).
 */
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

export const api = axios.create({ baseURL: `${API_URL}/api` })

/**
 * Render's free plan puts each service to sleep after ~15 min idle, and a sleeping Spring Boot
 * service needs ~1 min to boot. A request goes gateway -> service, so without help the two cold
 * starts happen one after another. Pinging every service's health endpoint on page load wakes
 * them all at the same time instead. VITE_WAKE_URLS = comma separated service origins.
 */
export function wakeServices() {
  const origins = [API_URL, ...(import.meta.env.VITE_WAKE_URLS ?? '').split(',')]
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean)
  for (const origin of new Set(origins)) {
    // no-cors: we don't need the response, only to start the service booting
    fetch(`${origin}/actuator/health`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {})
  }
}

// If a request takes a while, the backend is probably waking up: say so instead of a silent spinner
const SLOW_MS = 4000
const WAKE_TOAST = 'server-waking'
let pending = 0
let slowTimer: ReturnType<typeof setTimeout> | undefined

function requestStarted() {
  pending++
  if (pending === 1) {
    slowTimer = setTimeout(() => {
      toast.loading('Waking up the server…', {
        id: WAKE_TOAST,
        description: 'The free hosting plan sleeps when idle. This can take up to a minute.',
        duration: Infinity,
      })
    }, SLOW_MS)
  }
}

function requestFinished() {
  pending = Math.max(0, pending - 1)
  if (pending === 0) {
    clearTimeout(slowTimer)
    toast.dismiss(WAKE_TOAST)
  }
}

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  requestStarted()
  return config
})

// Token expired / invalid -> back to login
api.interceptors.response.use(
  (res) => {
    requestFinished()
    return res
  },
  (error) => {
    requestFinished()
    const isAuthCall = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/register')
    if (error.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem(TOKEN_KEY)
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

/** Turns any axios error into a human readable message. */
export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.message
    if (typeof msg === 'string' && msg && !msg.startsWith('Validation failed')) return msg
    if (err.response?.status === 400) return 'Please check the form – some fields are invalid.'
    if (!err.response) return 'Cannot reach the server. Is the backend running?'
  }
  return 'Something went wrong. Please try again.'
}
