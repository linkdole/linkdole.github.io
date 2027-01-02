import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const { version } = JSON.parse(readFileSync('./package.json', 'utf8')) as { version: string }

export default defineConfig({
  // 상대 경로('./')라서 저장소 이름이 무엇이든(/jeju-wifi/, /wifi/ …) 그대로 동작합니다.
  // 고정 경로가 필요하면 BASE_PATH=/저장소이름/ 으로 빌드하세요.
  base: process.env.BASE_PATH ?? './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon.svg'],
      manifest: {
        id: './',
        name: 'Jeju Wi-Fi – free Wi-Fi finder',
        short_name: 'Jeju Wi-Fi',
        description: 'Find free public Wi-Fi around Jeju Island. Works offline.',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFFDF9',
        theme_color: '#FFFDF9',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 화면·번역·와이파이 목록·글꼴을 모두 미리 저장 → 데이터 없이도 열립니다.
        globPatterns: ['**/*.{html,js,css,json,svg,png,webp,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
})
