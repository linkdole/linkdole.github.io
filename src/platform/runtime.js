import { Capacitor } from '@capacitor/core';

export const isNative = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform(); // 'ios' | 'android' | 'web'
export const STORE = import.meta.env.MODE === 'store'; // 앱스토어·플레이스토어용 빌드 (npm run build)
export const APP_VERSION = 'v10';
