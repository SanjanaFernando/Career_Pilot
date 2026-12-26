/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API Gateway origin without /api, e.g. https://careerpilot-gateway.onrender.com */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
