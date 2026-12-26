import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  server: {
    port: 5173,
    // Dev proxy: the browser calls /api/... on :5173 and Vite forwards it to the gateway.
    // Same origin => no CORS configuration needed.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
