/*
 * 주변 기기 목록을 읽는 자리(인터페이스). 화면은 canScan()과 scanNearby()만 안다.
 *
 * 앱으로 묶을 때 src/main.jsx에서 한 번 등록하면 1단계 화면에 '주변 이름 읽어 오기' 버튼이 나타난다.
 *
 *   registerScanner({
 *     wifi: async () => [{ name: 'IPCAM-1234', signal: -48 }],      // signal(dBm)은 없어도 된다
 *     bluetooth: async () => [{ name: 'Speaker', signal: -60 }],
 *   });
 *
 * 스토어 앱에서는 platform/nativeScanner.js가 등록한다.
 * - 안드로이드: Wi-Fi·블루투스 둘 다 가능 (위치·근처 기기 권한 필요)
 * - 아이폰: 애플이 주변 Wi-Fi 목록을 앱에 주지 않는다. bluetooth만 등록하고 Wi-Fi는 설정 앱에서 직접 본다.
 * - 웹(PWA): 둘 다 불가능. 등록하지 않으면 직접 확인하는 안내만 보인다.
 */
let scanner = null;

export const registerScanner = (impl) => {
  scanner = impl;
};
export const canScan = () => Boolean(scanner?.wifi || scanner?.bluetooth);

export const scanKinds = () => ['wifi', 'bluetooth'].filter((k) => scanner?.[k]);

/**
 * { items: [{ name, kind, signal? }], errors: [{ kind, code }] } 신호가 센 순서, 같은 이름은 한 번만.
 * code: DENIED(권한 없음) | LOCATION_OFF | WIFI_OFF | BLUETOOTH_OFF | FAILED. 한쪽이 실패해도 다른 쪽은 돌려준다.
 */
export async function scanNearby() {
  const kinds = scanKinds();
  await scanner?.prepare?.().catch(() => {}); // 권한 창이 겹치지 않게 한 번에 묻는다
  const results = await Promise.allSettled(kinds.map((k) => scanner[k]()));
  const best = new Map();
  const errors = [];
  results.forEach((r, i) => {
    const kind = kinds[i];
    if (r.status === 'rejected') return errors.push({ kind, code: r.reason?.code ?? 'FAILED' });
    for (const d of r.value) {
      const name = d.name?.trim();
      const key = `${kind}:${name}`;
      if (name && !(best.get(key)?.signal >= (d.signal ?? -999))) best.set(key, { ...d, name, kind });
    }
  });
  return { items: [...best.values()].sort((a, b) => (b.signal ?? -999) - (a.signal ?? -999)), errors };
}
