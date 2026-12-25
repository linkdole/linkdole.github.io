import { MOODS, MOOD_KEEP_MS } from '../config.js';
import { Emoji } from './Emoji.jsx';
import { Button, Sheet } from './ui.jsx';

/** 아직 유효한 '지금 뭐 해'. 4시간이 지나면 저절로 사라진다 */
export function activeMood(member, now) {
  const m = member?.mood;
  return m && member.sharing && now - m.at < MOOD_KEEP_MS ? MOODS.find((x) => x.id === m.id) || null : null;
}

export function MoodText({ mood }) {
  return <><Emoji e={mood.emoji} /> {mood.label}</>;
}

export function MoodSheet({ current, onPick, onClose }) {
  return (
    <Sheet title="지금 뭐 해?" onClose={onClose}>
      <p className="-mt-2 mb-3 text-sm text-muted">지도에서 내 얼굴 위에 4시간 동안 보입니다</p>
      <div className="grid grid-cols-4 gap-2">
        {MOODS.map((m) => (
          <button key={m.id} type="button" aria-pressed={current?.id === m.id} onClick={() => onPick(m)}
            className={`flex flex-col items-center gap-1 rounded-card py-3 text-[13px] font-bold ${current?.id === m.id ? 'bg-brand text-white' : 'bg-paper'}`}>
            <span className="text-[32px] leading-none"><Emoji e={m.emoji} /></span>{m.label}
          </button>
        ))}
      </div>
      {current && <Button tone="soft" className="mt-3 w-full" onClick={() => onPick(null)}>지우기</Button>}
    </Sheet>
  );
}
