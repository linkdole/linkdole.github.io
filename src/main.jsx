import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { isNative } from './platform/runtime.js';
import { applyLang } from './i18n.js';
import './platform/nativeScanner.js';
import './index.css';

applyLang();

createRoot(document.getElementById('root')).render(<App />);

// 스토어 앱 안에서는 파일이 이미 기기에 있으므로 서비스워커가 필요 없다.
if (import.meta.env.PROD && !isNative && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
