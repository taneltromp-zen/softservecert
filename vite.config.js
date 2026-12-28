import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // Build the public verification page alongside the app, so /verify exists in dist/
      input: {
        main: resolve(__dirname, 'index.html'),
        unsubscribe: resolve(__dirname, 'unsubscribe.html'),
        verify: resolve(__dirname, 'verify.html'),
        confirm: resolve(__dirname, 'auth/confirm.html'),
      },
    },
  },
})
