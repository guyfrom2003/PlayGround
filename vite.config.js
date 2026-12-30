import { resolve } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        physicsTest: resolve(import.meta.dirname, 'physics-test.html'),
        characterShowcase: resolve(import.meta.dirname, 'character-showcase.html'),
        gameplayTest: resolve(import.meta.dirname, 'gameplay-test.html'),
      },
    },
  },
  preview: {
    allowedHosts: ['live-52677954525-1.omgithub.com'],
  },
})
