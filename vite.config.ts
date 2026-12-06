import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Chemins relatifs : le même build marche à la racine d'un site ou dans un artefact
  base: './',
  build: { target: 'es2022', sourcemap: false },
})
