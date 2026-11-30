import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiUrl = env.VITE_API_URL
  const apiProxyTarget = apiUrl ? new URL(apiUrl).origin : undefined

  if (mode === 'development' && !apiUrl) {
    throw new Error('VITE_API_URL is required for the local API proxy')
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      // Same-origin тестовый путь: кука admin_session (SameSite=Lax) ходит
      // только в same-site — на кросс-доменный туннель напрямую её не послать.
      // OriginGuard бэкенда видит Origin: http://localhost:5173 — он в allowlist.
      ...(apiProxyTarget
        ? {
            proxy: {
              '/v1': {
                target: apiProxyTarget,
                changeOrigin: true,
              },
            },
          }
        : {}),
    },
  }
})
