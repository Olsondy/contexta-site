import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// Two static pages: / (Contexta) and /studio/ (Edition Loom). Hashed bundles land in assets/.
export default defineConfig({
  plugins: [react()],
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: { contexta: page('index.html'), studio: page('studio/index.html') },
    },
  },
})
