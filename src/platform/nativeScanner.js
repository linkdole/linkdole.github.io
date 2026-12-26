import { registerPlugin } from '@capacitor/core';
import { registerScanner } from './nearbyScan.js';
import { platform } from './runtime.js';

// native/nearby-names 플러그인. 이름과 신호 세기만 읽고 저장하거나 보내지 않는다.
const Nearby = registerPlugin('NearbyNames');
const read = (method) => async () => (await Nearby[method]()).items;

if (platform === 'android') registerScanner({ prepare: () => Nearby.requestPermissions(), wifi: read('wifi'), bluetooth: read('bluetooth') });
if (platform === 'ios') registerScanner({ bluetooth: read('bluetooth') }); // 애플은 주변 Wi-Fi 목록을 앱에 주지 않는다
