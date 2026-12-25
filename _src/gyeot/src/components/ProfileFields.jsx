import { MEMBER_COLORS, MEMBER_EMOJIS } from '../config.js';
import { Avatar, TextField } from './ui.jsx';

export const randomProfile = () => ({
  nickname: '',
  emoji: MEMBER_EMOJIS[0],
  color: MEMBER_COLORS[Math.floor(Math.random() * MEMBER_COLORS.length)],
});

export default function ProfileFields({ value, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch });
  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3">
        <Avatar member={value} size={56} />
        <div className="flex-1">
          <TextField label="내 닉네임" maxLength={12} placeholder="예: 아빠" value={value.nickname} onChange={(e) => set({ nickname: e.target.value })} />
        </div>
      </div>
      <div role="radiogroup" aria-label="내 이모지" className="grid grid-cols-8 gap-1">
        {MEMBER_EMOJIS.map((e) => (
          <button key={e} type="button" role="radio" aria-checked={value.emoji === e} aria-label={e} onClick={() => set({ emoji: e })}
            className={`grid h-11 place-items-center rounded-lg text-2xl ${value.emoji === e ? 'bg-tint ring-2 ring-brand' : ''}`}>
            {e}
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
