// Pengaturan Vite: aktifin React, Tailwind CSS, dan teruskan /api ke backend port 3001
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Konfigurasi Vite dengan plugin React, Tailwind CSS v4, dan proxy /api ke server Express (port 3001)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
