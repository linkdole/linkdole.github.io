import { Capacitor, registerPlugin } from '@capacitor/core';
import { isNative } from './runtime.js';

/*
 * 자기장 센서 연결부. 화면은 아래 start() 하나만 알면 된다.
 *   - 앱(Capacitor): @donovandb/capacitor-magnetometer 플러그인 ('Magnetometer')
 *   - 웹: Generic Sensor API의 Magnetometer (대부분의 브라우저에서 기본으로 꺼져 있음)
 * 플러그인을 바꾸더라도 이 파일만 고치면 된다.
 */
const NativeMagnetometer = registerPlugin('Magnetometer');
const total = ({ x, y, z }) => Math.hypot(x, y, z);

async function startNative(onValue) {
  const handle = await NativeMagnetometer.addListener('magnetometerData', (d) => onValue(total(d)));
  try {
    await NativeMagnetometer.startMagnetometerUpdates({ frequency: 15 });
  } catch (err) {
    handle.remove();
    throw err;
  }
  // 앱이 뒤로 갔다 오면 안드로이드 쪽 측정이 멈춰 있으므로 다시 켠다.
  const resume = async () => {
    if (document.hidden) return;
    await NativeMagnetometer.stopMagnetometerUpdates().catch(() => {});
    NativeMagnetometer.startMagnetometerUpdates({ frequency: 15 }).catch(() => {});
  };
  document.addEventListener('visibilitychange', resume);
  return () => {
    document.removeEventListener('visibilitychange', resume);
    handle.remove();
    NativeMagnetometer.stopMagnetometerUpdates().catch(() => {});
  };
}

function startWeb(onValue) {
  return new Promise((resolve, reject) => {
    const sensor = new window.Magnetometer({ frequency: 10 });
    const stop = () => sensor.stop();
    // 센서가 있다고 하고 값을 주지 않는 기기도 있어 2초만 기다린다.
    const timer = setTimeout(() => {
      stop();
      reject(new Error('no-reading'));
    }, 2000);
    sensor.addEventListener('reading', () => {
      clearTimeout(timer);
      resolve(stop);
      onValue(total(sensor));
    });
    sensor.addEventListener('error', (e) => {
      clearTimeout(timer);
      reject(e.error);
    });
    sensor.start();
  });
}

/** 측정을 시작하고 멈추는 함수를 돌려준다. 쓸 수 없는 환경이면 예외를 던진다. */
export async function startMagnetometer(onValue) {
  if (isNative && Capacitor.isPluginAvailable('Magnetometer')) return startNative(onValue);
  if ('Magnetometer' in window) return startWeb(onValue);
  throw new Error('unsupported');
}
