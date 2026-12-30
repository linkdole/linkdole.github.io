import { ChevronLeft, ChevronRight, Download, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isNative } from '../native/bridge.js';
import { monthStart, monthToShow, readMonth } from '../services/month.js';
import { drawMonth } from '../services/monthPicture.js';
import { monthCount, monthOf } from '../services/monsters.js';
import { Button, IconButton, Sheet } from './ui.jsx';

/** 우리 가족의 한 달: 한 장으로 그려 카톡으로 나눈다 */
export default function MonthSheet({ store, group, members, places, oldest, onClose }) {
  const [from, setFrom] = useState(() => monthToShow(Date.now()));
  const [made, setMade] = useState(null); // { from, url, file } 또는 { from, error }
  const [y, m] = [new Date(from).getFullYear(), new Date(from).getMonth() + 1];
  useEffect(() => {
    let live = true;
    let url = null;
    (async () => {
      const list = members.slice(0, 8);
      const facts = await readMonth(store, group.id, list.map((x) => x.id), places, from);
      const mons = Object.fromEntries(list.map((x) => [x.id, monthCount(x.mon, monthOf(from))]));
      const canvas = await drawMonth({ year: y, month: m, name: group.name, members: list, facts, mons });
      const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.92));
      if (!live) return;
      url = URL.createObjectURL(blob);
      setMade({ from, url, file: new File([blob], `kkiri-${y}-${String(m).padStart(2, '0')}.jpg`, { type: 'image/jpeg' }) });
    })().catch(() => live && setMade({ from, error: true }));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from]);
  const done = made?.from === from ? made : null;
  let can = false;
  try { can = Boolean(done?.file && navigator.canShare?.({ files: [done.file] })); } catch { /* 이 폰은 사진 나누기가 안 된다 */ }
  const share = async () => { try { await navigator.share({ files: [done.file] }); } catch { /* 보내기 창을 닫은 경우 */ } };
  return (
    <Sheet title="우리 가족의 한 달" onClose={onClose}>
      <div className="mb-2 flex items-center justify-center gap-2">
        <IconButton label="이전 달" disabled={monthStart(from, -1) < monthStart(oldest)} onClick={() => setFrom(monthStart(from, -1))}><ChevronLeft size={22} /></IconButton>
        <span className="min-w-32 text-center text-[17px] font-bold">{y}년 {m}월</span>
        <IconButton label="다음 달" disabled={monthStart(from, 1) > Date.now()} onClick={() => setFrom(monthStart(from, 1))}><ChevronRight size={22} /></IconButton>
      </div>
      <div className="grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-card bg-deep text-white">
        {done?.url ? <img src={done.url} alt={`우리 가족의 ${m}월`} className="size-full object-contain" /> : <p role="status" className="px-6 text-center font-bold">{done?.error ? '기록을 읽지 못했습니다. 잠시 뒤에 다시 열어 주세요' : '한 달 기록을 모으고 있어요'}</p>}
      </div>
      {can && <Button className="mt-3 h-14 w-full !bg-accent text-[17px] !text-ink" onClick={share}><Share2 size={20} /> 카톡으로 나누기</Button>}
      {done?.url && !can && !isNative && <a href={done.url} download={done.file.name} className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-card bg-accent text-[17px] font-bold text-ink"><Download size={20} /> 사진으로 저장</a>}
      {done?.url && !can && isNative && <p className="mt-3 text-center text-[15px] font-semibold text-muted">화면을 캡처해서 카톡으로 보내세요</p>}
      <p className="mt-2 text-center text-[13px] leading-[19px] text-muted">집에서 함께 있던 시간은 빼고 셉니다. 저장된 경로로 어림한 것입니다</p>
    </Sheet>
  );
}
