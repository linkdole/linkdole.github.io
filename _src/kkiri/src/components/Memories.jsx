import { Camera, MapPin, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { MEMORY_EMOJIS } from '../config.js';
import AlertPicker from './AlertPicker.jsx';
import { Emoji, PlaceIcon } from './Emoji.jsx';
import { preparePhoto } from '../services/imageService.js';
import { useLive } from '../hooks/useLive.js';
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

export function MemoryViewer({ memory, canDelete, onDelete, onClose }) {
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
    </Sheet>
  );
}

function MemoryForm({ place, onSave, onCancel }) {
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
      <label className="relative grid h-44 cursor-pointer place-items-center overflow-hidden rounded-card bg-paper font-bold focus-within:outline-3 focus-within:outline-accent">
        {photo
          ? <img src={photo.photo} alt="고른 사진" className="absolute inset-0 size-full object-contain" />
          : <span className="flex items-center gap-2"><Camera size={20} /> {busy === 'photo' ? '사진 준비 중' : '사진 고르기'}</span>}
        <input type="file" accept="image/*" onChange={pick} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`${place.name} 사진 고르기`} />
      </label>
      <div role="group" aria-label="이모지" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 py-1">
        {MEMORY_EMOJIS.map((x) => (
          <button key={x} type="button" aria-pressed={emoji === x} onClick={() => setEmoji(emoji === x ? null : x)}
            className={`grid size-11 shrink-0 place-items-center rounded-lg text-2xl ${emoji === x ? 'bg-tint ring-2 ring-brand' : ''}`}><Emoji e={x} /></button>
        ))}
      </div>
      <input value={memo} maxLength={60} onChange={(e) => setMemo(e.target.value)} aria-label="짧은 메모" placeholder="짧은 메모" className="h-12 w-full rounded-card bg-paper px-4 text-base" />
      {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
      <div className="flex gap-2">
        <Button tone="soft" className="flex-1" onClick={onCancel}>취소</Button>
        <Button className="flex-1" disabled={Boolean(busy) || !(photo || emoji || memo.trim())} onClick={save}>{busy === 'save' ? '저장 중' : '저장'}</Button>
      </div>
    </div>
  );
}

/** 장소 하나의 추억 모음 */
export function PlaceSheet({ store, groupId, place, people, uid, members, alerts, onAlert, onAdd, onOpenMemory, onEdit, onShowMap, onClose }) {
  const [adding, setAdding] = useState(false);
  const memories = useLive((cb, err) => store.subscribePlaceMemories(groupId, place.id, cb, err), null, [groupId, place.id]);
  if (adding) {
    return (
      <Sheet title={`${place.name}의 추억`} onClose={onClose}>
        <MemoryForm place={place} onCancel={() => setAdding(false)} onSave={async (m) => { await onAdd(place, m); setAdding(false); }} />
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
      <Button className="w-full" onClick={() => setAdding(true)}><Camera size={18} /> 추억 남기기</Button>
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
