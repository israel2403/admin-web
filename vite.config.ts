import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/admin/',
  plugins: [react()],
  server: { proxy: { '/api/v1/admin': 'http://127.0.0.1:3000', '/api/v1/sessions': process.env.IDENTITY_UPSTREAM ?? 'http://127.0.0.1:8080' } },
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] },
})
