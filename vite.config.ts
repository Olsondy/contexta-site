import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// Three static pages: / (home), /learn/ (Contexta), and /studio/ (Edition Loom).
export default defineConfig({
  plugins: [react()],
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: {
        home: page('index.html'),
        learn: page('learn/index.html'),
        studio: page('studio/index.html'),
      },
    },
  },
})
