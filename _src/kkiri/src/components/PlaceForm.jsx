import { PlaceIcon } from './Emoji.jsx';
import { useState } from 'react';
import { HOME_NAMES, PLACE_KINDS, PLACE_TABS, placeTab, RADIUS } from '../config.js';
import { asPin, canPin } from '../services/pins.js';
import { Button, TextField } from './ui.jsx';

/** 지도 아래에 붙는 장소 등록·수정 칸. 반경과 핀 위치는 지도에 바로 보인다 */
export default function PlaceForm({ draft, others = [], onChange, onSave, onCancel, onDelete }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState(() => placeTab(draft.kind));
  const [sure, setSure] = useState(false);
  const pin = asPin(draft);
  const old = draft.id || draft.pinId;
  const run = (fn) => async () => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch {
      setError('저장하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.');
      setBusy(false);
    }
  };
  const pickKind = (k) => {
    const auto = !draft.name.trim() || PLACE_KINDS.some((x) => x.label === draft.name);
    onChange({ kind: k.id, autoKind: false, ...(auto && k.id !== 'etc' ? { name: k.label } : {}) });
  };
  return (
    <div className="bg-card px-4 pt-4 pb-4">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">{old ? '장소 수정' : '장소 추가'}</h2>
        <button type="button" onClick={() => onChange({ step: 'spot', near: [], jump: null })} className="-my-2 min-h-11 text-[15px] font-bold text-brand underline">위치 바꾸기</button>
      </div>
      <div className="mb-2 grid grid-cols-4 gap-1 rounded-full bg-paper p-1">
        {PLACE_TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className={`h-9 rounded-full text-[15px] font-bold ${tab === t.id ? 'bg-deep text-white' : 'text-muted'}`}>{t.label}</button>
        ))}
      </div>
      <div key={tab} className="no-scrollbar -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4">
        {PLACE_KINDS.filter((k) => placeTab(k.id) === tab).map((k) => (
          <button key={k.id} type="button" aria-pressed={draft.kind === k.id} onClick={() => pickKind(k)}
            className={`flex w-[78px] shrink-0 flex-col items-center rounded-card pb-1.5 text-[13px] font-semibold whitespace-nowrap ${draft.kind === k.id ? 'bg-brand text-white' : 'bg-paper'}`}>
            <PlaceIcon kind={k.id} size={52} />{k.label}
          </button>
        ))}
      </div>
      <TextField label="이름" maxLength={20} placeholder={tab === 'home' ? '예: 민지 집' : '예: 태권도 학원'} value={draft.name} onChange={(e) => onChange({ name: e.target.value })} />
      {tab === 'home' && (
        <div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4">
          {HOME_NAMES.map((n) => <button key={n} type="button" aria-pressed={draft.name === n} onClick={() => onChange({ name: n, ...(placeTab(draft.kind) !== 'home' && { kind: 'home', autoKind: false }) })} className={`h-10 shrink-0 rounded-full px-3.5 text-[15px] font-semibold ${draft.name === n ? 'bg-brand text-white' : 'bg-tint text-ink'}`}>{n}</button>)}
        </div>
      )}
      {canPin(draft) && (
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          {[[true, '지도에 표시만', '작은 그림, 알림 없음'], [false, '우리 장소', '큰 그림, 도착 알림']].map(([v, name, hint]) => (
            <button key={name} type="button" aria-pressed={pin === v} onClick={() => onChange({ pin: v })} className={`min-h-14 rounded-card px-3 py-1.5 text-left ${pin === v ? 'bg-accent text-ink' : 'bg-paper'}`}><span className="block font-bold">{name}</span><span className="block text-[13px]">{hint}</span></button>
          ))}
        </div>
      )}
      {!pin && <label className="mt-3 block">
        <span className="flex items-baseline justify-between">
          <span className="text-xs font-semibold text-muted">반경</span>
          <span className="font-number text-xl">{draft.radius}<span className="ml-0.5 font-sans text-xs font-semibold text-muted">m</span></span>
        </span>
        <input type="range" className="w-full" min={RADIUS.min} max={RADIUS.max} step={RADIUS.step} value={draft.radius} onChange={(e) => onChange({ radius: Number(e.target.value) })} />
      </label>}
      {!old && others.length > 0 && (
        <fieldset className="mt-2">
          <legend className="mb-1.5 text-xs font-semibold text-muted">다른 그룹에도 넣기</legend>
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
            {others.map((g) => {
              const on = (draft.also || []).includes(g.id);
              return <button key={g.id} type="button" aria-pressed={on} onClick={() => onChange({ also: on ? draft.also.filter((x) => x !== g.id) : [...(draft.also || []), g.id] })} className={`min-h-11 shrink-0 rounded-full px-4 text-[15px] font-semibold ${on ? 'bg-brand text-white' : 'bg-paper'}`}>{g.name}</button>;
            })}
          </div>
        </fieldset>
      )}
      <p className="mt-1 mb-2.5 text-[13px] text-muted">{!old && '모두의 지도에 보입니다. '}{pin ? draft.id && '저장하면 이 장소의 도착·출발 알림은 없어집니다' : '도착·출발 알림은 저장한 뒤 고릅니다'}</p>
      {error && <p role="alert" className="mb-2 text-sm font-semibold text-danger">{error}</p>}
      <div className="flex gap-2">
        {old && (
          <Button tone={sure ? 'danger' : 'soft'} disabled={busy} onClick={sure ? run(onDelete) : () => setSure(true)}>
            {sure ? '정말 삭제' : '삭제'}
          </Button>
        )}
        <Button tone="soft" className="flex-1" onClick={onCancel}>취소</Button>
        <Button className="flex-1" disabled={busy || !draft.name.trim()} onClick={run(onSave)}>저장</Button>
      </div>
    </div>
  );
}
