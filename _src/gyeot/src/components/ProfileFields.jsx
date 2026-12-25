import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { MEMBER_COLORS, MEMBER_EMOJIS } from '../config.js';
import { prepareAvatar } from '../services/imageService.js';
import { Emoji } from './Emoji.jsx';
import { Avatar, Button, Sheet, TextField } from './ui.jsx';

export const randomProfile = () => ({
  nickname: '',
  emoji: MEMBER_EMOJIS[0],
  color: MEMBER_COLORS[Math.floor(Math.random() * MEMBER_COLORS.length)],
});

export default function ProfileFields({ value, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch });
  const [error, setError] = useState('');
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setError('');
    if (file) prepareAvatar(file).then((photo) => set({ photo }), () => setError('이 사진은 열 수 없습니다. 다른 사진을 골라 주세요.'));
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
          <ImagePlus size={19} /> {value.photo ? '다른 사진으로' : '내 사진으로 바꾸기'}
          <input type="file" accept="image/*" aria-label="사진첩에서 고르기" onChange={pick} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        {value.photo && <button type="button" onClick={() => set({ photo: null })} className="flex h-12 items-center gap-1.5 rounded-card bg-paper px-4 font-bold"><Trash2 size={17} /> 빼기</button>}
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
      <div role="radiogroup" aria-label="내 이모지" className="grid grid-cols-8 gap-1">
        {MEMBER_EMOJIS.map((e) => (
          <button key={e} type="button" role="radio" aria-checked={!value.photo && value.emoji === e} aria-label={e} onClick={() => set({ emoji: e, photo: null })}
            className={`grid h-11 place-items-center rounded-lg text-[28px] ${!value.photo && value.emoji === e ? 'bg-tint ring-2 ring-brand' : ''}`}>
            <Emoji e={e} />
          </button>
        ))}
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
  const [p, setP] = useState({ nickname: profile.nickname, emoji: profile.emoji, color: profile.color, photo: profile.photo || null });
  return (
    <Sheet title="내 프로필" onClose={onClose}>
      <ProfileFields value={p} onChange={setP} />
      <Button className="mt-4 w-full" disabled={!p.nickname.trim()} onClick={() => onSave({ ...p, nickname: p.nickname.trim() })}>저장</Button>
    </Sheet>
  );
}
