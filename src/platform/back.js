import { App } from '@capacitor/app';
import { platform } from './runtime.js';

// 나중에 열린 화면이 먼저 받는다. true를 돌려주면 처리한 것으로 본다.
const handlers = [];

export function onBack(handler) {
  handlers.push(handler);
  return () => handlers.splice(handlers.indexOf(handler), 1);
}

if (platform === 'android') {
  App.addListener('backButton', () => {
    for (const handler of [...handlers].reverse()) if (handler()) return;
    App.minimizeApp();
  });
}
