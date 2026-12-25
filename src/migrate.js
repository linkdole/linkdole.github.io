// 예전 이름(gyeot)으로 저장된 이 기기의 설정을 한 번만 이어받는다
try {
  for (const k of Object.keys(localStorage)) {
    const next = k.replace(/^gyeot/, 'kkiri');
    if (next !== k && localStorage.getItem(next) === null) localStorage.setItem(next, localStorage.getItem(k));
  }
} catch { /* 저장이 막힌 브라우저 */ }
