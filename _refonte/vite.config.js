import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        // three.js reste dans le chunk chargé à la demande (import dynamique de Building).
        manualChunks: {
          motion: ['framer-motion', 'gsap', 'lenis'],
        },
      },
    },
  },
})
