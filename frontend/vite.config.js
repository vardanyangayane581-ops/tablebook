import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// shared/ թղթապանակը (ստուգումներ, մարզեր, միջոցառումների տեսակներ) օգտագործում են
// և՛ սերվերը, և՛ React էջերը
const shared = fileURLToPath(new URL('../shared', import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@shared': shared },
  },
  server: {
    fs: { allow: ['..'] },
    // Մշակման ժամանակ (npm run dev) API հարցումները ուղարկում ենք Express սերվերին
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
