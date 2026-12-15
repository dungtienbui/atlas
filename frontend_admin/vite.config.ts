import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// CMS app, served under /admin on the same origin as the public site.
// The build goes to dist/admin so Nginx can serve it with `root .../dist`.
// https://vite.dev/config/
export default defineConfig({
  base: '/admin/',
  plugins: [react(), tailwindcss()],
  server: { port: 5174, strictPort: true },
  preview: { port: 5174, strictPort: true },
  build: { outDir: 'dist/admin', emptyOutDir: true },
})
