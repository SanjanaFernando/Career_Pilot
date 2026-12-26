import axios from 'axios'

export const TOKEN_KEY = 'careerpilot.token'

/**
 * API Gateway origin, e.g. https://careerpilot-gateway.onrender.com (set on Vercel).
 * Empty = same origin: requests go to /api and are proxied by Vite (dev) or nginx (Docker).
 */
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

export const api = axios.create({ baseURL: `${API_URL}/api` })

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Token expired / invalid -> back to login
api.interceptors.response.use(
  (res) => res,
  (error) => {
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
