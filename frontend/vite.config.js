import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const isDev = mode === 'development'
  const apiTarget = isDev
    ? (process.env.VITE_API_BASE_URL || 'http://localhost:3000')
    : process.env.VITE_API_BASE_URL || ''

  return {
    plugins: [
      react(),
      tailwindcss()
    ],
    server: {
      host: true,
      proxy: isDev && apiTarget ? {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        }
      } : undefined,
    }
  }
})