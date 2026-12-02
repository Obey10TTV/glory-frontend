import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import staticSite from './scripts/staticSite.mjs'

export default defineConfig({
  plugins: [react(), staticSite()],
  server: {
    host: '0.0.0.0',
    port: 3000
  },
  preview: {
    host: '0.0.0.0',
    port: 4173
  }
})
