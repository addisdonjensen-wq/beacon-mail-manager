import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev
export default defineConfig({
  base: '/beacon-mail-manager/',
  plugins: [
    react(),
    tailwindcss()
  ],
})
