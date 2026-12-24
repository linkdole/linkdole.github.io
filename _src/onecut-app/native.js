'use strict';
/* 스토어 앱에서만 얹는 기능: 진짜 알림, 사진 앱에 바로 저장, 백업 파일 내보내기 */
(() => {
  const Cap = window.Capacitor, plug = n => Cap.registerPlugin(n);
  const Notif = plug('LocalNotifications'), Files = plug('Filesystem'), Share = plug('Share'), App = plug('App'), Photos = plug('PhotoSaver');
  const android = Cap.getPlatform() === 'android';

  // 안드로이드는 앱이 알려 주는 여백 값을, 아이폰은 기본 값을 쓴다
  const css = document.createElement('style');
  css.textContent = `:root{--safe:var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px));--top:var(--safe-area-inset-top,env(safe-area-inset-top,0px))}
.app{padding-top:calc(var(--top) + 22px)}.sheet{padding-top:calc(var(--top) + 14px)}
body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}textarea,input{-webkit-user-select:text;user-select:text}`;
  document.head.append(css);

  Object.assign(JA, {
    '정해 둔 시간에 알림으로 알려 드려요. 이미 사진을 남긴 날에는 울리지 않아요.': '決めた時間に通知でお知らせします。もう写真を残した日には鳴りません。',
    '앱을 지우면 함께 사라지니 가끔 백업해 주세요.': 'アプリを削除すると一緒に消えるので、ときどきバックアップしてください。',
    '사진과 메모는 이 기기에만 저장돼요. 앱을 지우면 함께 사라지니 가끔 백업해 주세요.': '写真とメモは、この端末だけに保存されます。アプリを削除すると一緒に消えるので、ときどきバックアップしてください。',
    '오늘의 한 컷을 남길 시간이에요.': '今日の一枚を残す時間です。',
    '지금 이 순간을 그대로 한 장 담아 보세요.': '今この瞬間を、そのまま一枚。',
    '촬영 시간 알림': '撮影時間の通知',
    '알림이 꺼져 있어요. 휴대폰 설정에서 이 앱의 알림을 켜 주세요.': '通知がオフになっています。端末の設定で、このアプリの通知をオンにしてください。',
    '사진 앱에 저장했어요.': '写真アプリに保存しました。',
    '사진 저장이 막혀 있어요. 휴대폰 설정에서 이 앱의 사진 추가를 허용해 주세요.': '写真を保存できません。端末の設定で、このアプリに写真の追加を許可してください。',
  });
  applyLang();

  const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

  /* 사진 앱에 바로 저장 */
  saveImage = async rec => {
    let f;
    try { f = await cardP; } catch (e) { console.error(e); return toast(tr('이미지를 만들지 못했어요. 다시 열어 주세요.')); }
    try { await Photos.save({ data: await b64(f), name: f.name }); toast(tr('사진 앱에 저장했어요.')); }
    catch (e) { console.error(e); toast(e?.code === 'DENIED' ? tr('사진 저장이 막혀 있어요. 휴대폰 설정에서 이 앱의 사진 추가를 허용해 주세요.') : tr('저장하지 못했어요. 다시 한 번 눌러 주세요.')); }
  };

  /* 백업 파일: 조금씩 나눠 적은 뒤 공유 창으로 내보낸다 */
  saveBackup = async () => {
    const f = bkFile, dir = 'CACHE', path = `backup/${f.name}`, STEP = 3 * 256 * 1024;
    if (bkBusy) return;
    bkBusy = true;
    try {
      await Files.rmdir({ path: 'backup', directory: dir, recursive: true }).catch(() => {});
      for (let i = 0; i < f.size; i += STEP) {
        const data = await b64(f.slice(i, i + STEP));
        await (i ? Files.appendFile({ path, directory: dir, data }) : Files.writeFile({ path, directory: dir, data, recursive: true }));
      }
      const { uri } = await Files.getUri({ path, directory: dir });
      try { await Share.share({ files: [uri] }); }
      catch (e) { if (/cancel/i.test(e?.message || '')) return; throw e; }
      lastBk = f.madeAt; store.set('backup', lastBk).catch(() => {}); dropBk();
    } catch (e) { console.error(e); toast(tr('백업하지 못했어요. 다시 한 번 눌러 주세요.')); }
    finally { bkBusy = false; renderBk(); }
  };

  /* 알림: 앞으로 30일치를 날짜별로 예약한다. 사진을 남긴 날은 뺀다 */
  const DAYS = 30, ID = 7000;
  let last = '', job = Promise.resolve(), ready = false, t;
  async function sync() {
    const now = new Date(), list = [];
    if (remind) {
      const [h, m] = remind.split(':').map(Number), have = new Set(shots.map(s => s.date));
      for (let i = 0; i < DAYS; i++) {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m);
        if (at > now && !have.has(keyOf(at))) list.push({ id: ID + i, title: tr('오늘의 한 컷을 남길 시간이에요.'), body: tr('지금 이 순간을 그대로 한 장 담아 보세요.'), schedule: { at, allowWhileIdle: true }, ...(android && { channelId: 'remind' }) });
      }
    }
    const sig = lang + list.map(n => +n.schedule.at).join();
    if (sig === last) return;
    if (android) await Notif.createChannel({ id: 'remind', name: tr('촬영 시간 알림'), importance: 3 });
    await Notif.cancel({ notifications: Array.from({ length: DAYS }, (_, i) => ({ id: ID + i })) });
    if (list.length && (await Notif.checkPermissions()).display === 'granted') await Notif.schedule({ notifications: list });
    else if (list.length) return; // 허용되면 다시 예약
    last = sig;
  }
  const queue = () => { if (!ready) return; clearTimeout(t); t = setTimeout(() => { job = job.then(sync).catch(console.error); }, 400); };

  const home = renderHome; renderHome = (...a) => { queue(); return home(...a); };
  const set = setRemind;
  setRemind = async v => {
    if (v && !remind) {
      let p = await Notif.checkPermissions();
      if (p.display !== 'granted') p = await Notif.requestPermissions();
      if (p.display !== 'granted') toast(tr('알림이 꺼져 있어요. 휴대폰 설정에서 이 앱의 알림을 켜 주세요.'));
    }
    await set(v);
  };
  Notif.addListener('localNotificationActionPerformed', () => { closeDetail(); go('home'); });
  App.addListener('resume', () => { last = ''; tick(); queue(); });
  if (android) App.addListener('backButton', () => { if (dlg.open) closeDetail(); else if (!/privacy/.test(location.pathname) && tab !== 'home') go('home'); else App.minimizeApp(); });

  // 저장된 기록을 다 읽은 뒤부터 예약을 시작한다
  Promise.all([store.all(), store.get('remind')]).then(() => setTimeout(() => { ready = true; queue(); }, 600)).catch(console.error);
})();
