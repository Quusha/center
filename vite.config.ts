/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { firebaseConfig } from './src/data/firebase-config.ts'

/**
 * Строгая CSP только для сборки: в режиме разработки Vite вставляет
 * встроенные скрипты горячей перезагрузки, их CSP бы заблокировала.
 */
function csp(): Plugin {
  const authHost = firebaseConfig.authDomain ? `https://${firebaseConfig.authDomain}` : ''
  const policy = [
    "default-src 'self'",
    // apis.google.com нужен Firebase Auth для входа через Google
    "script-src 'self' https://apis.google.com",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com ${authHost}`.trim(),
    `frame-src ${authHost} https://accounts.google.com`.replace('  ', ' '),
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'center-csp',
    apply: 'build',
    transformIndexHtml: (html) =>
      html.replace('<!--CSP-->', `<meta http-equiv="Content-Security-Policy" content="${policy}">`),
  }
}

export default defineConfig(() => {
  return {
    base: '/center/',
    plugins: [
      react(),
      csp(),
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['icon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Ситуационный центр',
          short_name: 'Центр',
          description: 'Личная панель целей',
          lang: 'ru',
          start_url: '/center/#/today',
          scope: '/center/',
          display: 'standalone',
          background_color: '#ffffff',
          theme_color: '#0b4ea2',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          navigateFallback: '/center/index.html',
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    build: {
      target: 'es2022',
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/@firebase/firestore') || id.includes('node_modules/firebase/firestore')) return 'firestore'
            if (id.includes('node_modules/@firebase/auth') || id.includes('node_modules/firebase/auth')) return 'auth'
            if (id.includes('node_modules/react')) return 'react'
            return undefined
          },
        },
      },
    },
    test: {
      include: ['src/**/*.test.ts'],
      environment: 'node',
      // расчёты проверяем во времени владельца, UTC+5
      env: { TZ: 'Asia/Almaty' },
    },
  }
})
