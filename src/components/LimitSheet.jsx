import { SIGNS } from '../services/roadLimit.js';
import { Button, Sheet } from './ui.jsx';

/** 도로 표지판 모양의 제한 속도. 모르면 ? */
export function Sign({ limit, size = 36, dim }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-white font-extrabold tracking-tighter text-[#231c25] ${dim ? 'opacity-60' : ''}`}
      style={{ width: size, height: size, border: `${Math.round(size * 0.13)}px solid #e0191f`, fontSize: size * 0.4 }}>{limit || '?'}</span>
  );
}

/** 이 길의 제한 속도를 실제 표지판대로 고친다. 가족 모두의 지도에 같이 쓴다 */
export default function LimitSheet({ road, onPick, onClose }) {
  return (
    <Sheet title="표지판은 몇이었나요?" onClose={onClose}>
      <p className="-mt-2 mb-3 text-sm text-muted">{road.road ? `${road.road} · 둘레 3km` : '이름 없는 길 · 둘레 300m'}. 고르면 가족 모두에게 적용됩니다.</p>
      <div className="grid grid-cols-5 gap-2">
        {SIGNS.map((n) => (
          <button key={n} type="button" aria-label={`제한 속도 ${n}`} aria-pressed={road.sure && road.limit === n} onClick={() => onPick(n)}
            className={`grid place-items-center rounded-card py-2 ${road.sure && road.limit === n ? 'bg-tint ring-2 ring-brand' : 'bg-paper'}`}><Sign limit={n} size={48} /></button>
        ))}
      </div>
      <p className="mt-3 text-[13px] text-muted">운전 중에는 옆 사람이 눌러 주세요. 빨갛게 떴던 길은 차를 세운 뒤 30분 안에도 고칠 수 있습니다.</p>
      {road.fixed && <Button tone="soft" className="mt-3 w-full" onClick={() => onPick(null)}>원래대로 되돌리기</Button>}
    </Sheet>
  );
}
