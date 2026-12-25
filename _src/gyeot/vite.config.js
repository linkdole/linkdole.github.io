import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './', // GitHub Pages 하위 폴더와 Capacitor 양쪽에서 그대로 동작
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 },
  plugins: [react(), tailwindcss()],
});
