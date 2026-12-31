import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createApi } from './server/api.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const api = createApi({ ...env, ...process.env })
  return {
    plugins: [react(), {
      name: 'roam-api',
      configureServer(server) { server.middlewares.use(api) },
      configurePreviewServer(server) { server.middlewares.use(api) }
    }, {
      name: 'version-roam-offline-shell',
      apply: 'build',
      writeBundle(options, bundle) {
        const version=createHash('sha256').update(Object.keys(bundle).sort().join('|')).digest('hex').slice(0,12)
        const file=resolve(options.dir||'dist','sw.js')
        writeFileSync(file,readFileSync(file,'utf8').replace('roam-shell-v1','roam-shell-'+version))
      }
    }],
    base: './'
  }
})
