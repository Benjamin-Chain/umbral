import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Rutas relativas: la demo funciona en GitHub Pages bajo /umbral/ sin configurar nada más.
export default defineConfig({
  plugins: [react()],
  base: './',
})
