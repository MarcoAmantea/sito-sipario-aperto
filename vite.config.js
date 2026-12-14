import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ mode, command }) => {
  const { VITE_FIREBASE_API_KEY } = loadEnv(mode, root, 'VITE_FIREBASE_')
  if (command === 'build' && !/^AIza[\w-]{35}$/.test(VITE_FIREBASE_API_KEY || '')) {
    throw new Error('Configura VITE_FIREBASE_API_KEY in .env.local o sul provider per abilitare la redazione.')
  }
  return {
    plugins: [react()],
    build: { rollupOptions: { input: {
      sito: fileURLToPath(new URL('./index.html', import.meta.url)),
      redazione: fileURLToPath(new URL('./redazione.html', import.meta.url)),
    } } },
    server: { port: 5173, open: true },
  }
})
