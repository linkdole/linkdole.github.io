import { Camera, Flag, Images, MapPin, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { MEMORY_EMOJIS } from '../config.js';
import AlertPicker from './AlertPicker.jsx';
import { Emoji, PlaceIcon } from './Emoji.jsx';
import { preparePhoto } from '../services/imageService.js';
import { distanceM } from '../services/geo.js';
import { useLive } from '../hooks/useLive.js';
import Report from './Report.jsx';
import { Button, Sheet } from './ui.jsx';

export const dateText = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
};

export function PlaceCover({ place, size = 40 }) {
  const style = { width: size, height: size };
  return place.cover
    ? <img src={place.cover} alt="" className="shrink-0 rounded-lg object-cover" style={style} />
    : <PlaceIcon kind={place.kind} size={size} />;
}

export function MemoryTile({ memory, showPlace, onOpen }) {
  return (
    <button type="button" onClick={onOpen} className="min-w-0 text-left">
      {memory.photo
        ? <img src={memory.photo} alt={memory.memo || `${memory.placeName} 사진`} loading="lazy" className="aspect-square w-full rounded-card object-cover" />
        : <span className="grid aspect-square w-full place-items-center rounded-card bg-tint text-6xl"><Emoji e={memory.emoji || '📝'} /></span>}
      {showPlace && <span className="mt-1.5 block truncate px-1 text-sm font-bold">{memory.placeName}</span>}
      <span className={`block truncate px-1 text-[13px] leading-[18px] text-muted ${showPlace ? '' : 'mt-1'}`}>{memory.memo || dateText(memory.at)}</span>
    </button>
  );
}

export function MemoryViewer({ memory, mine, groupId, toast, canDelete, onDelete, onClose }) {
  const [report, setReport] = useState(false);
  if (report) return <Report groupId={groupId} uid={memory.uid} name={memory.nickname} what={memory.id} toast={toast} onBlocked={onClose} onClose={() => setReport(false)} />;
  const [sure, setSure] = useState(false);
  return (
    <Sheet title={memory.placeName} onClose={onClose}>
      {memory.photo
        ? <img src={memory.photo} alt={memory.memo || '추억 사진'} className="max-h-[52dvh] w-full rounded-card bg-paper object-contain" />
        : <div className="grid h-44 place-items-center rounded-card bg-tint text-8xl"><Emoji e={memory.emoji || '📝'} /></div>}
      {memory.memo && <p className="mt-3 text-lg leading-7 font-semibold">{memory.photo && memory.emoji && <><Emoji e={memory.emoji} /> </>}{memory.memo}</p>}
      <p className="mt-1 text-sm text-muted">{memory.nickname}, {dateText(memory.at)}</p>
      {canDelete && (
        <Button tone={sure ? 'danger' : 'soft'} className="mt-4 w-full" onClick={sure ? onDelete : () => setSure(true)}>
          <Trash2 size={17} /> {sure ? '정말 삭제' : '삭제'}
        </Button>
      )}
      {!mine && <button type="button" onClick={() => setReport(true)} className="mx-auto mt-2 flex min-h-11 items-center gap-1 px-3 text-[13px] font-semibold text-muted"><Flag size={13} /> 신고·차단</button>}
    </Sheet>
  );
}

function MemoryForm({ children, ready = true, onSave, onCancel }) {
  const [photo, setPhoto] = useState(null);
  const [emoji, setEmoji] = useState(null);
  const [memo, setMemo] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy('photo');
    setError('');
    try {
      setPhoto(await preparePhoto(file));
    } catch {
      setError('이 사진을 열지 못했습니다. 다른 사진을 골라 주세요.');
    }
    setBusy('');
  };
  const save = async () => {
    setBusy('save');
    setError('');
    try {
      await onSave({ photo: photo?.photo || null, thumb: photo?.thumb || null, emoji, memo: memo.trim() });
    } catch {
      setError('저장하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.');
      setBusy('');
    }
  };
  return (
    <div className="space-y-3">
      {(photo || busy === 'photo') && (
        <div className="grid h-52 place-items-center overflow-hidden rounded-card bg-paper font-bold">
          {photo ? <img src={photo.photo} alt="고른 사진" className="size-full object-contain" /> : '사진 준비 중'}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {[[Camera, '사진 찍기', 'environment', 'bg-accent text-ink'], [Images, '앨범에서 고르기', undefined, 'bg-tint text-ink']].map(([Icon, label, capture, tone]) => (
          <label key={label} className={`relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-card font-bold focus-within:outline-3 focus-within:outline-deep ${tone} ${photo ? 'h-14' : 'h-28'}`}>
            {!photo && <Icon size={30} />}{photo ? `다시 ${label.split(' ').pop()}` : label}
            <input type="file" accept="image/*" capture={capture} onChange={pick} className="absolute inset-0 cursor-pointer opacity-0" aria-label={label} />
          </label>
        ))}
      </div>
      {children}
      <div role="group" aria-label="이모지" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 py-1">
        {MEMORY_EMOJIS.map((x) => (
          <button key={x} type="button" aria-pressed={emoji === x} onClick={() => setEmoji(emoji === x ? null : x)}
            className={`grid size-11 shrink-0 place-items-center rounded-lg text-2xl ${emoji === x ? 'bg-tint ring-2 ring-brand' : ''}`}><Emoji e={x} /></button>
        ))}
      </div>
      <input value={memo} maxLength={60} onChange={(e) => setMemo(e.target.value)} aria-label="짧은 메모" placeholder="한 줄 메모 (안 적어도 됩니다)" className="h-12 w-full rounded-card bg-paper px-4 text-base" />
      {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
      <div className="flex gap-2">
        <Button tone="soft" className="flex-1" onClick={onCancel}>취소</Button>
        <Button className="flex-1" disabled={!ready || Boolean(busy) || !(photo || emoji || memo.trim())} onClick={save}>{busy === 'save' ? '저장 중' : '저장'}</Button>
      </div>
    </div>
  );
}

/** 앨범에서 바로 사진 남기기. 어디 사진인지는 가까운 장소부터 고른다 */
export function AddPhotoSheet({ places, here, onSave, onAddPlace, onClose }) {
  const list = here ? [...places].sort((a, b) => distanceM(a, here) - distanceM(b, here)) : places;
  const [id, setId] = useState(list[0]?.id);
  const place = places.find((p) => p.id === id);
  if (!list.length) {
    return (
      <Sheet title="사진 남기기" onClose={onClose}>
        <p className="mb-4">사진은 장소에 붙여 모읍니다. 먼저 집이나 자주 가는 곳을 하나 추가해 주세요.</p>
        <Button className="w-full" onClick={onAddPlace}><MapPin size={18} /> 장소 추가하기</Button>
      </Sheet>
    );
  }
  return (
    <Sheet title="사진 남기기" onClose={onClose}>
      <MemoryForm ready={Boolean(place)} onCancel={onClose} onSave={async (m) => { await onSave(place, m); onClose(); }}>
        <div>
          <h3 className="mb-1.5 text-xs font-semibold text-muted">어디 사진인가요?</h3>
          <div role="group" aria-label="장소 고르기" className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
            {list.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === id} onClick={() => setId(p.id)} className={`flex h-12 shrink-0 items-center gap-1.5 rounded-full pr-4 pl-2 font-bold ${p.id === id ? 'bg-brand text-white' : 'bg-paper'}`}><PlaceIcon kind={p.kind} size={34} />{p.name}</button>
            ))}
          </div>
        </div>
      </MemoryForm>
    </Sheet>
  );
}

/** 장소 하나의 추억 모음 */
export function PlaceSheet({ store, groupId, place, people, uid, members, alerts, onAlert, onAdd, onOpenMemory, onEdit, onShowMap, onClose }) {
  const [adding, setAdding] = useState(false);
  const memories = useLive((cb, err) => store.subscribePlaceMemories(groupId, place.id, cb, err), null, [groupId, place.id]);
  if (adding) {
    return (
      <Sheet title={`${place.name}에 사진 남기기`} onClose={onClose}>
        <MemoryForm onCancel={() => setAdding(false)} onSave={async (m) => { await onAdd(place, m); setAdding(false); }} />
      </Sheet>
    );
  }
  return (
    <Sheet title={place.name} onClose={onClose}>
      <div className="-mt-3 mb-3 flex items-center gap-3">
        <PlaceIcon kind={place.kind} size={96} />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold">{people.length ? people.join(', ') : '지금은 아무도 없습니다'}</p>
          <p className="text-muted">반경 {place.radius}m</p>
        </div>
      </div>
      <Button className="w-full" onClick={() => setAdding(true)}><Camera size={18} /> 사진·메모 남기기</Button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button tone="soft" onClick={onShowMap}><MapPin size={17} /> 지도에서 보기</Button>
        <Button tone="soft" onClick={onEdit}><Pencil size={16} /> 장소 수정</Button>
      </div>
      <AlertPicker place={place} members={members.filter((m) => m.id !== uid)} alerts={alerts} onChange={onAlert} />
      <h3 className="mt-5 text-lg font-bold">추억</h3>
      {memories?.length === 0 && <p className="py-3 text-muted">아직 남긴 추억이 없습니다</p>}
      {memories?.length > 0 && (
        <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-3">
          {memories.map((m) => <MemoryTile key={m.id} memory={m} onOpen={() => onOpenMemory(m)} />)}
        </div>
      )}
    </Sheet>
  );
}
