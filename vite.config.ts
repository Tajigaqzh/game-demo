import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/game-demo/' : '/',
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    {
      name: 'tetris-log-mock',
      configureServer(server) {
        server.middlewares.use('/__mock/tetris-log', (request, response, next) => {
          if (request.method !== 'POST') return next()
          let body = ''
          request.on('data', (chunk) => { body += chunk })
          request.on('end', () => {
            let sessionId = 'unknown'
            try { sessionId = String(JSON.parse(body).sessionId || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '') } catch { /* ignore malformed log entries */ }
            const logPath = path.resolve(`.codex/tetris-runtime-${sessionId}.log`)
            fs.mkdirSync(path.dirname(logPath), { recursive: true })
            fs.appendFileSync(logPath, `${body}\n`, 'utf8')
            response.statusCode = 204
            response.end()
          })
        })
      },
    },
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
  },
})
