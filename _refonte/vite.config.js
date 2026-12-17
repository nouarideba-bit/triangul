import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    // Accueil à la racine : fichiers rangés à part pour ne pas se mélanger aux assets du site
    assetsDir: process.env.VITE_ROOT === '' ? 'assets/accueil' : 'assets',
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
