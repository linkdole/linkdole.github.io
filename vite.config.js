import { cpSync, rmSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// 스토어판: 웹에서만 쓰는 파일과 태그를 빼고, 글꼴을 앱 안에 넣어 인터넷 없이도 똑같이 보이게 한다.
const storeOnly = {
  name: 'store-build',
  transformIndexHtml: (html) =>
    html
      .replace(/^\s*<(meta (property="og:|name="(claude:|apple-|mobile-))|link (rel="(alternate|manifest|icon|apple-touch-icon)"|id="font"))[^>]*>\n/gm, '')
      .replace('</head>', '  <link rel="stylesheet" href="./fonts/font.css" />\n  </head>'),
  closeBundle() {
    for (const f of ['sw.js', 'manifest.webmanifest', 'manifest.ja.webmanifest', 'ja', 'og.jpg', 'og-ja.jpg', 'privacy.html', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'])
      rmSync(`dist/${f}`, { recursive: true, force: true });
    cpSync('native/fonts', 'dist/fonts', { recursive: true });
    cpSync('native/old-webview.html', 'dist/old-webview.html');
  },
};

export default defineConfig(({ mode }) => ({
  // 상대 경로로 빌드해야 GitHub Pages 하위 폴더와 Capacitor 양쪽에서 그대로 열린다.
  base: './',
  plugins: [react(), tailwindcss(), mode === 'store' && storeOnly],
  build: { outDir: mode === 'store' ? 'dist' : 'dist-web' },
}));
