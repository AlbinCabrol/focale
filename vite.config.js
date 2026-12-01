import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// BASE_PATH est fourni par le workflow GitHub Pages (ex. "/focale/").
// En local il vaut "/".
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
})
