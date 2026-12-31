import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { MEMBER_COLORS, MEMBER_EMOJIS } from '../config.js';
import { FACE_TABS, facePhoto, faceStyle } from '../services/faces.js';
import { prepareAvatar } from '../services/imageService.js';
import { Emoji } from './Emoji.jsx';
import { Avatar, Button, Sheet, TextField } from './ui.jsx';

const PEOPLE = ['🧑', '👨', '👩', '👦', '👧', '👴', '👵', '👶', '🧔'];
const ANIMALS = MEMBER_EMOJIS.filter((e) => !PEOPLE.includes(e));

export const randomProfile = () => ({
  nickname: '',
  emoji: MEMBER_EMOJIS[0],
  color: MEMBER_COLORS[Math.floor(Math.random() * MEMBER_COLORS.length)],
});

export default function ProfileFields({ value, onChange }) {
  const set = (patch) => onChange((v) => ({ ...v, ...patch }));
  const [error, setError] = useState('');
  const [tab, setTab] = useState(!value.photo && ANIMALS.includes(value.emoji) ? 'animal' : 'all');
  const list = useRef(null);
  const last = useRef(0); // 빠르게 여러 얼굴을 눌러 봐도 마지막에 누른 얼굴이 남는다
  const choose = (face) => {
    const turn = ++last.current;
    setError('');
    set({ face });
    facePhoto(face).then((photo) => turn === last.current && set({ photo }), () => turn === last.current && (set({ face: null }), setError('얼굴을 불러오지 못했습니다. 다시 눌러 주세요.')));
  };
  const pick = async (e) => {
    last.current++;
    const file = e.target.files?.[0];
    e.target.value = '';
    setError('');
    if (file) prepareAvatar(file).then((photo) => set({ photo, face: null }), () => setError('이 사진은 열 수 없습니다. 다른 사진을 골라 주세요.'));
  };
  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3">
        <label className="relative cursor-pointer rounded-full focus-within:outline-3 focus-within:outline-accent">
          <Avatar member={value} size={68} />
          <span className="absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full bg-ink text-white"><Camera size={15} /></span>
          <input type="file" accept="image/*" aria-label="내 얼굴 사진 고르기" onChange={pick} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        <div className="flex-1">
          <TextField label="내 닉네임" maxLength={12} placeholder="예: 아빠" value={value.nickname} onChange={(e) => set({ nickname: e.target.value })} />
        </div>
      </div>
      <div className="flex gap-2">
        <label className="relative flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-card bg-tint font-bold text-brand focus-within:outline-3 focus-within:outline-accent">
          <ImagePlus size={19} /> {value.photo && !value.face ? '다른 사진으로' : '내 사진 넣기'}
          <input type="file" accept="image/*" aria-label="사진첩에서 고르기" onChange={pick} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        {value.photo && !value.face && <button type="button" onClick={() => set({ photo: null })} className="flex h-12 items-center gap-1.5 rounded-card bg-paper px-4 font-bold"><Trash2 size={17} /> 빼기</button>}
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
      <div>
        <div role="tablist" aria-label="얼굴 종류" className="flex gap-1">
          {FACE_TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); list.current?.scrollTo(0, 0); }}
              className={`h-11 flex-1 rounded-full text-[15px] font-bold ${tab === t.id ? 'bg-ink text-white' : 'text-muted'}`}>{t.label}</button>
          ))}
        </div>
        <div ref={list} role="radiogroup" aria-label="내 얼굴" className="mt-2 grid h-[272px] auto-rows-min grid-cols-5 gap-2 overflow-y-auto overscroll-contain rounded-card bg-paper p-2.5">
          {FACE_TABS.find((t) => t.id === tab).faces.map((n) => (
            <button key={n} type="button" role="radio" aria-checked={value.face === n} aria-label={`얼굴 ${n}`} onClick={() => choose(n)} style={{ ...faceStyle(n), ...(value.face === n && { boxShadow: `0 0 0 2px #fff, 0 0 0 5px ${value.color}` }) }}
              className={`aspect-square rounded-full transition-transform active:scale-90 ${value.face === n ? 'scale-95' : ''}`} />
          ))}
          {tab === 'animal' && ANIMALS.map((e) => (
            <button key={e} type="button" role="radio" aria-checked={!value.photo && value.emoji === e} aria-label={e} onClick={() => { last.current++; set({ emoji: e, photo: null, face: null }); }}
              style={!value.photo && value.emoji === e ? { boxShadow: `0 0 0 2px #fff, 0 0 0 5px ${value.color}` } : undefined} className="grid aspect-square place-items-center rounded-full bg-white text-[36px] transition-transform active:scale-90">
              <Emoji e={e} />
            </button>
          ))}
        </div>
      </div>
      <div role="radiogroup" aria-label="내 색상" className="grid grid-cols-8 gap-1">
        {MEMBER_COLORS.map((c, i) => (
          <button key={c} type="button" role="radio" aria-checked={value.color === c} aria-label={`색상 ${i + 1}`} onClick={() => set({ color: c })} className="grid h-11 place-items-center">
            <span className="size-8 rounded-full" style={{ background: c, boxShadow: value.color === c ? `0 0 0 3px #fff, 0 0 0 6px ${c}` : 'none' }} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** 내 프로필 고치기: 설정 화면과 지도에서 함께 쓴다 */
export function EditProfile({ profile, onSave, onClose }) {
  const [p, setP] = useState({ nickname: profile.nickname, emoji: profile.emoji, color: profile.color, photo: profile.photo || null, face: profile.face || null });
  return (
    <Sheet title="내 프로필" onClose={onClose}>
      <ProfileFields value={p} onChange={setP} />
      <Button className="mt-4 w-full" disabled={!p.nickname.trim()} onClick={() => onSave({ ...p, nickname: p.nickname.trim() })}>저장</Button>
    </Sheet>
  );
}
