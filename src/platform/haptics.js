import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { isNative } from './runtime.js';

// 앱에서는 네이티브 진동, 웹에서는 지원 기기(주로 안드로이드)만 진동. 미지원이면 조용히 넘어간다.
const web = (pattern) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* 진동 미지원 */
  }
};

export const tap = () => (isNative ? Haptics.impact({ style: ImpactStyle.Light }).catch(() => {}) : web(12));
export const alertBuzz = (strong) =>
  isNative ? Haptics.vibrate({ duration: strong ? 320 : 140 }).catch(() => {}) : web(strong ? [160, 70, 160] : 120);
