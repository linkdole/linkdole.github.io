/**
 * 폰 알림 표시. 웹에서는 앱이 열려 있거나 막 내려간 동안에만 뜬다.
 * 앱을 완전히 닫아도 받으려면 FCM 푸시 또는 네이티브 앱이 필요하다(README 참고).
 */
import { Capacitor } from '@capacitor/core';

const supported = () => typeof Notification !== 'undefined';

export const notifyService = {
  register() {
    if ('serviceWorker' in navigator && !Capacitor.isNativePlatform()) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  },
  permission() {
    return supported() ? Notification.permission : 'unsupported';
  },
  async request() {
    return supported() ? Notification.requestPermission() : 'unsupported';
  },
  async show(title, body) {
    if (!supported() || Notification.permission !== 'granted') return;
    const options = { body, icon: './icon-192.png', tag: `${title}${body}` };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) await reg.showNotification(title, options);
      else new Notification(title, options);
    } catch {
      /* 알림을 못 띄워도 앱 안 기록에는 남는다 */
    }
  },
};
