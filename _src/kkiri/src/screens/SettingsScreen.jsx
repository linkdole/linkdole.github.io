import { SosTelRow } from '../components/Sos.jsx';
import { CAR_TABS, CARS, carOf, seats, topSeats } from '../services/cars.js';
import { TRAIL_TABS, trailHtml } from '../services/trail.js';
import { satTile } from '../components/SatLayer.jsx';
import { Check, KeyRound, Plus, RefreshCw, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EditProfile } from '../components/ProfileFields.jsx';
import { Avatar, Button, Card, Label, Sheet, TextField, Toggle, TopBar } from '../components/ui.jsx';
import { APP_VERSION, CONTACT, PRIVACY_URL, TRACK_KEEP_DAYS } from '../config.js';
import { isNative } from '../native/bridge.js';
import { blockedIn, onBlock, unblock } from '../services/block.js';
import { hasPush } from '../native/push.js';
import { locationService } from '../services/locationService.js';
import { notifyService } from '../services/notifyService.js';

/** 지도 종류 고르기: 작은 그림과 이름 */
/** 우리 동네의 실제 위성 사진 두 장(가로로 이어 붙인다) */
function satTiles(at) {
  const z = 17;
  const n = 2 ** z;
  const r = (at.lat * Math.PI) / 180;
  const x = Math.floor(((at.lng + 180) / 360) * n);
  const y = Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
  return [x, x + 1].map((c) => satTile(z, c, y));
}
function MapChoice({ name, on, onClick, art: [land, road, park, water], photo }) {
  const [real, setReal] = useState(Boolean(photo));
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`overflow-hidden rounded-card text-left ${on ? 'ring-3 ring-accent' : 'ring-1 ring-line'}`}>
      <span className="relative block">
      <svg viewBox="0 0 160 76" className="block w-full" aria-hidden="true">
        <rect width="160" height="76" fill={land} />
        <path d="M0 0h52L34 32 0 40Z" fill={park} /><path d="M160 76H96l22-26 42-8Z" fill={water} />
        {photo && !real && [[60, 8], [78, 10], [98, 6], [118, 12], [138, 8], [62, 46], [44, 52], [22, 54], [80, 50], [128, 30], [146, 26]].map(([x, y], i) => <rect key={x} x={x} y={y} width="12" height="9" fill={['#B4654A', '#7b6481', '#E4DFD2', '#8C8F88'][i % 4]} />)}
        <path d="M-4 62 60 34 164 22M66 -4 92 80" stroke={road} strokeWidth="6" fill="none" />
      </svg>
      {real && <span aria-hidden="true" className="absolute inset-0 flex">{satTiles(photo).map((src) => <img key={src} src={src} alt="" onError={() => setReal(false)} className="h-full w-1/2 object-cover" />)}</span>}
      </span>
      <span className="flex h-11 items-center justify-between bg-card px-3 font-bold">{name}{on && <Check size={19} className="text-brand" />}</span>
    </button>
  );
}
/** 아이폰: 앱을 닫아도 오는 알림 */
function PushRow({ push, gid, toast }) {
  const [state, setState] = useState(push.state);
  useEffect(() => push.listen(setState), [push]);
  const text = { on: '도착·한마디·SOS를 알려 줍니다', denied: '폰 설정에서 끼리의 알림을 허용해 주세요', wait: '알림 서버를 준비하는 중입니다', error: '알림 서버에 연결하지 못했습니다' }[state] || '알림을 준비하는 중입니다';
  const tryIt = async () => {
    try {
      const r = await push.test(gid);
      toast(r.ok ? '시험 알림을 보냈습니다. 앱을 닫고 기다려 보세요' : '시험 알림을 보내지 못했습니다');
    } catch {
      toast('시험 알림을 보내지 못했습니다');
    }
  };
  return (
    <button type="button" onClick={state === 'on' ? tryIt : push.retry} className="flex min-h-14 w-full items-center gap-3 border-t border-line py-3 text-left">
      <span className="flex-1"><span className="block font-semibold">앱을 닫아도 알림</span><Label className="mt-0.5">{text}</Label></span>
      <span className="shrink-0 text-sm font-bold text-brand">{state === 'on' ? '시험해 보기' : state === 'denied' ? '설정 열기' : '다시'}</span>
    </button>
  );
}
/** 지금 코드: 옆 사람 폰에 보면서 넣어 줄 때. 첫 화면의 6칸과 같은 모양이다 */
function CodeNow({ code, toast }) {
  if (!code) return null;
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); toast('초대 코드를 복사했습니다'); } catch { toast('복사하지 못했습니다. 다시 눌러 주세요.'); }
  };
  return (
    <button type="button" onClick={copy} aria-label={`지금 초대 코드 ${[...code].join(' ')}, 누르면 복사`} className="mt-3 block w-full border-t border-white/20 pt-3 text-left">
      <span className="flex items-baseline justify-between gap-2"><span className="font-bold">지금 초대 코드</span><span className="text-[13px] text-white/80">누르면 복사</span></span>
      <span data-testid="code-now" className="mt-2 grid grid-cols-6 gap-1.5">
        {[...code].map((c, i) => <span key={i} className="grid h-13 place-items-center rounded-card bg-paper font-number text-[28px] leading-none text-ink">{c}</span>)}
      </span>
      <span className="mt-2 block text-[13px] leading-5 text-white/80">옆에서 넣어 줄 때는 그 폰의 끼리 첫 화면에 이 6자리를 넣으세요</span>
    </button>
  );
}
/** 차로 달릴 때 뒤로 날리는 꼬리 고르기. 가족 지도에도 같은 꼬리로 보인다 */
function TrailCard({ me, onPick }) {
  const [now, setNow] = useState(me.trail || 'fire');
  const fun = me.trailFun !== false;
  const [car, setCar] = useState(carOf(me) || 0);
  const [tab, setTab] = useState((CAR_TABS.find((t) => t.cars.some((c) => c.id === car)) || CAR_TABS[0]).id);
  const [kind, setKind] = useState((TRAIL_TABS.find((t) => t.trails.some((x) => x.id === now)) || TRAIL_TABS[0]).id);
  const ride = CARS[car - 1];
  const over = ride?.over; // 지도에서는 위에서 본 모습으로 달린다
  const seat = ride && (over ? topSeats(over, 1) : seats(ride, 1))[0];
  return (
    <Card className="!pb-1">
      <h2 className="text-sm font-bold">달릴 때 내 차</h2>
      <p className="mt-0.5 text-[13px] text-muted">차로 이동하면 내 얼굴이 이 차를 탑니다. 가족 지도에도 보입니다.</p>
      <div className="trail-show sticky top-[calc(env(safe-area-inset-top)+64px)] z-10 shadow-md shadow-ink/15" aria-hidden="true">
        <div className={`pin ${ride ? 'car' : ''}`} style={{ '--h': '90deg' }}><div dangerouslySetInnerHTML={{ __html: `${trailHtml(now)}<div class="pin-nose"></div>` }} style={{ '--c': me.color }} /></div>
        {over ? (
          <div className="pin"><div className="pin-car top" style={{ width: over.w, height: over.h }}><div className="turn" style={{ '--car': '90deg' }}><img className="car" src={over.src} alt="" /><div className="seat" style={{ left: seat.x, top: seat.y }}><span className="absolute -translate-1/2"><Avatar member={me} size={seat.size} /></span></div></div></div></div>
        ) : ride ? (
          <div className="pin"><div className="pin-car" style={{ width: ride.w, height: ride.h }}><img className="car" src={ride.src} alt="" /><span className="absolute" style={{ left: seat.left, top: seat.top }}><Avatar member={me} size={seat.size} /></span></div></div>
        ) : <span><Avatar member={me} size={58} /></span>}
      </div>
      <div role="tablist" aria-label="차 종류" className="mt-2 flex gap-1">
        {CAR_TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`h-11 flex-1 rounded-full text-[15px] font-bold ${tab === t.id ? 'bg-ink text-white' : 'text-muted'}`}>{t.label}</button>
        ))}
      </div>
      <div role="radiogroup" aria-label="내 차" className="mt-2 grid grid-cols-4 gap-1.5">
        {[...CAR_TABS.find((t) => t.id === tab).cars, { id: 0, name: '얼굴 그대로' }].map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={car === c.id} onClick={() => { setCar(c.id); onPick({ car: c.id }); }}
            className={`flex min-h-[74px] flex-col items-center justify-center gap-1 rounded-card px-0.5 text-[12px] leading-[14px] font-semibold ${car === c.id ? 'bg-tint ring-2 ring-brand' : 'bg-paper'}`}>
            {c.id ? <img src={c.src} alt="" loading="lazy" className="h-9 w-auto" /> : <Avatar member={me} size={36} />}{c.name}
          </button>
        ))}
      </div>
      <h2 className="mt-4 text-sm font-bold">뒤로 날리는 꼬리</h2>
      <div role="tablist" aria-label="꼬리 종류" className="mt-2 flex gap-1">
        {TRAIL_TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={kind === t.id} onClick={() => setKind(t.id)} className={`h-11 flex-1 rounded-full text-[15px] font-bold ${kind === t.id ? 'bg-ink text-white' : 'text-muted'}`}>{t.label}</button>
        ))}
      </div>
      <div role="radiogroup" aria-label="꼬리 모양" className="mt-2 grid grid-cols-4 gap-1.5">
        {TRAIL_TABS.find((t) => t.id === kind).trails.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={now === t.id} onClick={() => { setNow(t.id); onPick({ trail: t.id }); }}
            className={`flex min-h-[74px] flex-col items-center justify-center gap-1 rounded-card px-0.5 text-[12px] leading-[14px] font-semibold ${now === t.id ? 'bg-tint ring-2 ring-brand' : 'bg-paper'}`}>
            <img src={`./trails/${t.id}.webp`} alt="" className="size-9" />{t.name}
          </button>
        ))}
      </div>
      <div className="mt-2 border-t border-line"><Toggle label="특별할 때는 저절로 바꾸기" hint="셋 이상 한 차에 타면 다이아몬드, 집에 ‘가는 중’이면 금덩이" checked={fun} onChange={(v) => onPick({ trailFun: v })} /></div>
    </Card>
  );
}
function Rename({ name, onSave, onClose }) {
  const [v, setV] = useState(name);
  return (
    <Sheet title="그룹 이름" onClose={onClose}>
      <TextField label="이름" maxLength={20} value={v} onChange={(e) => setV(e.target.value)} />
      <Button className="mt-4 w-full" disabled={!v.trim()} onClick={() => onSave(v.trim())}>저장</Button>
    </Sheet>
  );
}

export default function SettingsScreen({ onDays, onInvite, onMeet, onCity, push, map, store, uid, group, groups, info, members, wake, setWake, onPick, onForm, onForgetVisited, onLeaving, toast, always }) {
  const [sheet, setSheet] = useState(null);
  const [newCode, setNewCode] = useState(false);
  const [perm, setPerm] = useState(() => notifyService.permission());
  const [blocked, setBlocked] = useState(() => blockedIn(group.id));
  useEffect(() => onBlock(() => setBlocked(blockedIn(group.id))), [group.id]);
  const isOwner = info?.ownerUid === uid;

  const act = async (fn, done) => {
    try {
      await fn();
      if (done) toast(done);
    } catch {
      toast('처리하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.');
    }
  };
  const close = () => setSheet(null);

  const confirmSheets = {
    renew: { title: '초대 코드 바꾸기', text: '지금까지 보낸 초대장과 코드로는 더 이상 들어올 수 없게 됩니다. 이미 들어온 가족은 그대로입니다.', button: '새 코드 만들기', run: () => store.renewCode(group.id), done: '새 초대 코드를 만들었습니다' },
    clear: { title: '내 이동이력 삭제', text: '이 그룹에 저장된 내 이동 경로, 다녀온 동네, 알림 기록을 모두 지웁니다. 장소에 남긴 추억은 그대로입니다. 되돌릴 수 없습니다.', button: '모두 삭제', run: async () => { await store.clearMyHistory(uid, group.id); onForgetVisited(group.id); }, done: '이동이력을 삭제했습니다' },
    leave: {
      title: '그룹 나가기',
      text: members.length > 1 ? '내 위치와 이동이력이 이 그룹에서 지워집니다. 장소에 남긴 사진과 메모는 가족 앨범에 남으니, 지우려면 나가기 전에 삭제하세요. 다시 들어오려면 초대 코드가 필요합니다.' : '마지막 사람이라 그룹의 장소, 추억, 기록이 모두 삭제됩니다. 되돌릴 수 없습니다.',
      button: '나가기',
      run: async () => {
        onLeaving(true);
        try {
          await store.leaveGroup(uid, group.id);
        } catch (e) {
          onLeaving(false);
          throw e;
        }
      },
    },
  };
  confirmSheets.wipe = {
    title: '탈퇴하고 모두 지우기', button: '모두 지우고 탈퇴',
    text: `들어가 있는 그룹 ${groups.length}곳에서 모두 나가고 내 위치, 이동이력, 메시지, 사진과 메모를 지웁니다. 혼자 있는 그룹은 통째로 없어집니다. 되돌릴 수 없습니다.`,
    run: async () => {
      onLeaving(true);
      try {
        await store.deleteMe(uid, groups.map((g) => g.id));
      } catch (e) {
        onLeaving(false);
        throw e;
      }
      try { localStorage.clear(); } catch { /* 이미 비어 있다 */ }
      location.reload();
    },
  };
  const kick = sheet?.kick && members.find((m) => m.id === sheet.kick);
  const ask = kick
    ? { title: `${kick.nickname} 내보내기`, text: '이 사람의 위치와 이동 경로를 지웁니다.', button: '내보내기', run: () => store.removeMember(group.id, kick.id, { newCode }), done: `${kick.nickname} 님을 내보냈습니다` }
    : confirmSheets[sheet];

  return (
    <div className="h-full overflow-y-auto pb-[calc(120px+env(safe-area-inset-bottom))]">
      <TopBar><h1 className="text-xl font-bold">설정</h1></TopBar>
      <div className="space-y-2 px-3 pt-3">
        <section className="rounded-sheet bg-brand p-4 text-white">
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 text-[19px] leading-7 font-bold">가족에게 초대장을 보내세요<span className="block text-[13px] leading-5 font-semibold text-white/80">받은 사람은 눌러서 바로 들어옵니다</span></p>
            <span aria-hidden="true" className="postcard mini"><span className="postcard-in"><span className="postcard-stamp"><img src="./invite-cat.webp" alt="" /></span></span></span>
          </div>
          <Button className="mt-2 h-14 w-full !bg-accent text-[17px] !text-ink" onClick={onInvite}><UserPlus size={20} /> 초대하기</Button>
          <CodeNow code={info?.inviteCode} toast={toast} />
        </section>

        <Card className="!pb-1">
          <h2 className="mb-2 text-sm font-bold">지도 모양</h2>
          <div role="group" aria-label="지도 종류" className="grid grid-cols-2 gap-2">
            <MapChoice name="일반 지도" on={!map.sat} onClick={() => map.setSat(false)} art={map.mode === 'night' ? ['#241927', '#5c4c60', '#302233', '#160e18'] : ['#F3EEE3', '#FBDDBB', '#D9E5C6', '#B9DAD9']} />
            <MapChoice name="위성 지도" on={map.sat} onClick={() => map.setSat(true)} photo={map.at} art={['#5C6B4A', '#D8D3C4', '#34502F', '#2F5A6B']} />
          </div>
          {!map.sat && <Toggle label="밤 지도" hint="저녁 7시부터 아침 6시까지는 저절로 켜집니다" checked={map.mode === 'night'} onChange={(v) => map.setMode(v ? 'night' : 'day')} />}
          <div className={map.sat ? '' : 'border-t border-line'}><Toggle label="오늘 발자취" hint="가족을 누르면 오늘 다닌 길을 그립니다" checked={map.path} onChange={map.setPath} /></div>
          <div className="border-t border-line"><Toggle label="단속 카메라" hint="고정식, 이동식, 구간단속. 달릴 때 500m 앞부터 알리고, 구간단속은 평균 속도를 잽니다" checked={map.cams} onChange={map.setCams} /></div>
          <div className="border-t border-line"><Toggle label="도로 표지판" hint="좌회전 금지, 유턴 되는 곳, 일방통행, 높이 제한 등. 지도를 가까이 보면 나옵니다" checked={map.signs} onChange={map.setSigns} /></div>
          <div className="border-t border-line"><Toggle label="몬스터 잡기" hint="걸을 때만 잡힙니다. 10km/h 이상이면 구경만 합니다" checked={map.mons} onChange={map.setMons} /></div>
          {isOwner && <div className="border-t border-line"><Toggle label="커피컵을 잡아라" hint="방장에게만 보입니다. 켜면 이 그룹에서 바로 시작하고, 선물은 방장이 줍니다" checked={map.cupOn} onChange={map.setCup} /></div>}
          {map.gone.length > 0 && (
            <details className="border-t border-line py-3">
              <summary className="cursor-pointer font-bold">지도에서 뺀 곳 {map.gone.length}</summary>
              <ul>{map.gone.map((g) => (
                <li key={`${g.name}${g.lat}`} className="flex min-h-12 items-center gap-2"><span className="min-w-0 flex-1 truncate text-[15px]">{g.name}</span><button type="button" onClick={() => map.onBack(g)} className="min-h-11 shrink-0 px-2 text-[13px] font-bold text-brand">다시 보이기</button></li>
              ))}</ul>
            </details>
          )}
        </Card>

        <TrailCard me={{ ...group, ...members.find((m) => m.id === uid) }} onPick={(patch) => act(() => Promise.all(groups.map((g) => store.updateProfile(uid, g.id, patch))))} />

        <Card className="!py-1"><SosTelRow toast={toast} /></Card>

        <Card className="!pb-3">
          <h2 className="text-sm font-bold">그룹 전환</h2>
          {groups.map((g) => (
            <button key={g.id} type="button" onClick={() => onPick(g.id)} aria-current={g.id === group.id} className="flex w-full items-center gap-3 border-b border-line py-2.5 text-left last:border-0">
              <Avatar member={g} size={36} />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{g.name}</span><Label>{g.nickname}, {g.sharing ? '위치 공유 중' : '위치 공유 꺼짐'}</Label></span>
              {g.id === group.id && <Check size={22} className="text-brand" aria-label="지금 보는 그룹" />}
            </button>
          ))}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button tone="soft" className="!px-2" onClick={() => onForm('create')}><Plus size={17} /> 새 그룹 추가</Button>
            <Button tone="soft" className="!px-2" onClick={() => onForm('join')}><KeyRound size={16} /> 코드로 입장</Button>
          </div>
        </Card>

        {store.demo && (
          <Card>
            <h2 className="text-sm font-bold">체험해 보기</h2>
            <p className="mt-0.5 mb-2 text-[13px] text-muted">가족이 보낸 것처럼 알림을 받아 봅니다</p>
            <div className="grid grid-cols-2 gap-2">
              <Button tone="soft" className="!px-1 text-sm" onClick={() => store.demo.arrive(group.id)}>도착·출발</Button>
              <Button tone="soft" className="!px-1 text-sm" onClick={() => onMeet(members.slice(0, 3))}>가족 만남</Button>
              <Button tone="soft" className="!px-1 text-sm" onClick={() => onCity({ name: members[1]?.nickname, member: members[1], from: '제주', to: '서울' })}>다른 도시 도착</Button>
              <Button tone="soft" className="!px-1 text-sm" onClick={() => onCity({ name: members[2]?.nickname, member: members[2], from: '제주', to: '일본 오사카', abroad: true })}>다른 나라 도착</Button>
              <Button tone="soft" className="!px-1 text-sm" onClick={() => store.demo.message(group.id)}>한마디</Button>
              <Button tone="soft" className="!px-1 text-sm" onClick={() => store.demo.sos(group.id)}>SOS 받기</Button>
            </div>
          </Card>
        )}

        <Card className="!py-1">
          <button type="button" onClick={() => setSheet('profile')} className="flex w-full items-center gap-3 border-b border-line py-3 text-left">
            <Avatar member={group} /> <span className="flex-1 truncate font-bold">{group.nickname}</span> <span className="text-sm font-semibold text-muted">프로필 바꾸기</span>
          </button>
          <button type="button" onClick={onDays} className="flex min-h-[52px] w-full items-center justify-between border-b border-line text-left"><span className="font-bold">가족 기념일</span><span className="text-sm font-semibold text-muted">생일, 결혼기념일, 기일</span></button>
          <Toggle label="이 그룹에 내 위치 공유" hint={group.sharing ? '끄면 지도에서 내 위치가 바로 사라집니다' : '지금은 아무도 내 위치를 볼 수 없습니다'} checked={group.sharing} onChange={(v) => act(() => store.setSharing(uid, group.id, v))} />
          {!locationService.supportsBackground && (
            <div className="border-t border-line">
              <Toggle label="화면 켜 두기" hint="웹에서는 화면이 꺼지면 위치가 멈춥니다" checked={wake} onChange={setWake} disabled={!navigator.wakeLock} />
            </div>
          )}
          {always.step && group.sharing && (
            <button type="button" onClick={always.open} disabled={always.step === 'done'} className="flex min-h-14 w-full items-center gap-3 border-t border-line py-3 text-left">
              <span className="flex-1"><span className="block font-semibold">앱을 닫아도 위치 공유</span><Label className="mt-0.5">{always.step === 'done' ? '켜져 있습니다' : '폰에서 허용이 더 필요합니다'}</Label></span>
              {always.step === 'done' ? <Check size={22} className="text-brand" /> : <span className="text-sm font-bold text-brand">켜기</span>}
            </button>
          )}
          {hasPush && <PushRow push={push} gid={group.id} toast={toast} />}
          {!isNative && <div className="border-t border-line">
            <Toggle
              label="폰 알림"
              hint={perm === 'denied' ? '폰 설정에서 이 앱의 알림을 허용해 주세요' : perm === 'unsupported' ? '아이폰은 홈 화면에 추가한 뒤 켤 수 있습니다' : perm === 'granted' ? '앱이 열려 있는 동안 알려 줍니다' : '켜면 알림 허용 창이 뜹니다'}
              checked={perm === 'granted'}
              disabled={perm !== 'default'}
              onChange={async () => setPerm(await notifyService.request())}
            />
          </div>}
        </Card>

        <Card>
          <h2 className="text-sm font-bold">그룹원 {members.length}명</h2>
          {members.map((m) => (
            <div key={m.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
              <Avatar member={m} size={36} />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{m.nickname}</span><Label>{m.id === info?.ownerUid ? '방장' : m.sharing ? '위치 공유 중' : '위치 공유 꺼짐'}</Label></span>
              {isOwner && m.id !== uid && <button type="button" onClick={() => { setNewCode(false); setSheet({ kick: m.id }); }} className="min-h-11 px-2 text-sm font-semibold text-muted">내보내기</button>}
            </div>
          ))}
          {Object.entries(blocked).map(([id, name]) => (
            <div key={id} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
              <span className="min-w-0 flex-1 truncate font-semibold text-muted">{name} <span className="text-[13px]">차단함</span></span>
              <button type="button" onClick={() => { unblock(group.id, id); toast('차단을 풀었습니다'); }} className="min-h-11 px-2 text-sm font-semibold text-brand">차단 풀기</button>
            </div>
          ))}
          {isOwner && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button tone="soft" className="!px-2" onClick={() => setSheet('rename')}>그룹 이름 바꾸기</Button>
              <Button tone="soft" className="!px-2" onClick={() => setSheet('renew')}><RefreshCw size={16} /> 코드 바꾸기</Button>
            </div>
          )}
        </Card>

        <Card className="!py-1">
          <button type="button" onClick={() => setSheet('clear')} className="block w-full border-b border-line py-3 text-left font-semibold">내 이동이력 삭제<Label className="mt-0.5">경로는 {TRACK_KEEP_DAYS}일이 지나면 자동으로 지워집니다</Label></button>
          <button type="button" onClick={() => setSheet('leave')} className="block min-h-12 w-full border-b border-line py-3 text-left font-semibold text-danger">그룹 나가기</button>
          <button type="button" onClick={() => setSheet('wipe')} className="block min-h-12 w-full py-3 text-left font-semibold text-danger">탈퇴하고 모두 지우기</button>
        </Card>
      </div>
      <p className="mt-2 flex justify-center gap-5 text-[13px] font-semibold text-muted">
        <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center underline">개인정보·위치정보 안내</a>
        <a href={`mailto:${CONTACT}`} className="flex min-h-11 items-center underline">문의·신고</a>
      </p>
      <p className="px-6 text-center text-[10px] leading-4 text-muted">지도 OpenFreeMap, OpenMapTiles, OpenStreetMap, 브이월드(국토교통부), EOxCloudless(Copernicus Sentinel 2024) · 이모티콘 끼리 냥이, 찍어찍어!, Microsoft Fluent Emoji<br />{APP_VERSION}</p>

      {sheet === 'profile' && <EditProfile profile={group} onClose={close} onSave={(p) => { act(() => store.updateProfile(uid, group.id, p)); close(); }} />}
      {sheet === 'rename' && <Rename name={group.name} onClose={close} onSave={(n) => { act(() => store.renameGroup(group.id, n)); close(); }} />}
      {ask && (
        <Sheet title={ask.title} onClose={close}>
          <p className="mb-4">{ask.text}</p>
          {kick && (
            <label className="mb-4 flex items-start gap-3 rounded-card bg-paper p-3">
              <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-brand" checked={newCode} onChange={(e) => setNewCode(e.target.checked)} />
              <span className="font-semibold">다시 못 들어오게 초대 코드도 바꾸기<Label className="mt-0.5">바꾸면 다른 가족에게 이미 보낸 초대장도 못 쓰게 됩니다</Label></span>
            </label>
          )}
          <Button tone={sheet === 'renew' ? 'brand' : 'danger'} className="w-full" onClick={() => { act(ask.run, ask.done); close(); }}>{ask.button}</Button>
        </Sheet>
      )}
    </div>
  );
}
