import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

// "npm run falso" arma la app con una base en memoria, para probar pantallas sin Firebase.
export default defineConfig(({ mode }) => ({
  resolve: {
    alias:
      mode === 'falso'
        ? [{ find: './datos.js', replacement: fileURLToPath(new URL('./pruebas/datos-falsos.js', import.meta.url)) }]
        : [],
  },
  build: { chunkSizeWarningLimit: 900 },
}))
