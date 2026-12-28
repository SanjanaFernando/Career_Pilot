/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API Gateway origin without /api, e.g. https://careerpilot-gateway.onrender.com */
  readonly VITE_API_URL?: string
  /** Comma separated backend service origins to wake up on page load (Render free tier) */
  readonly VITE_WAKE_URLS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
