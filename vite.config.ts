import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Cada publicação no GitHub Actions tem um número próprio, então a versão sobe sozinha a cada push.
const build = process.env.GITHUB_RUN_NUMBER
const date = new Date().toLocaleString('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short',
})

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(build ? `1.${build} (${date})` : 'de desenvolvimento') },
  // Endereço do GitHub Pages: https://felipewind.github.io/kanban/
  base: '/kanban/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
      manifest: {
        name: 'Kanban',
        short_name: 'Kanban',
        description: 'Seus quadros Kanban no computador e no celular.',
        lang: 'pt-BR',
        display: 'standalone',
        background_color: '#e9eef0',
        theme_color: '#12343b',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
