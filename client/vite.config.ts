import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// During development, calls to /api go to the ASP.NET Core API on port 5261.
// The browser sees one address, so the API needs no CORS setup.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5273,
    strictPort: true,
    proxy: { '/api': 'http://localhost:5261' },
  },
})
