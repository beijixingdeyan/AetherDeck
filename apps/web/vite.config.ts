import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // 直接引用共享包源码，开发期无需预构建
      '@aether/shared': fileURLToPath(
        new URL('../../packages/shared/src/index.ts', import.meta.url),
      ),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: true },
      '/docs': { target: 'http://127.0.0.1:8787', changeOrigin: false },
      '/openapi.json': { target: 'http://127.0.0.1:8787', changeOrigin: false },
    },
  },
  preview: {
    port: 4173,
    // 生产预览同样代理 API，保证构建产物可独立预览与 e2e 可用
    proxy: {
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: true },
      '/docs': { target: 'http://127.0.0.1:8787', changeOrigin: false },
      '/openapi.json': { target: 'http://127.0.0.1:8787', changeOrigin: false },
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // 代码分割：vendor 与图表/流程库独立 chunk，提升首屏
        manualChunks: {
          react: ['react', 'react-dom', 'react-router'],
          vendor: ['@tanstack/react-query', 'zustand', 'framer-motion'],
          charts: ['recharts'],
          flow: ['@xyflow/react'],
        },
      },
    },
  },
})
