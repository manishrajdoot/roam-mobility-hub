import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createApi } from './server/api.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const api = createApi({ ...env, ...process.env })
  return {
    plugins: [react(), {
      name: 'roam-api',
      configureServer(server) { server.middlewares.use(api) },
      configurePreviewServer(server) { server.middlewares.use(api) }
    }],
    base: './'
  }
})
