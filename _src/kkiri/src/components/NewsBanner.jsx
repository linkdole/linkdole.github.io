import { Users, X } from 'lucide-react';
import { useEffect } from 'react';
import { agoLabel, newsLine } from '../services/news.js';
import { EmojiText } from './Emoji.jsx';
import { Avatar } from './ui.jsx';

const SHOW = 6000;
/** 새 한마디·도착 소식. 누르면 한마디는 답장, 나머지는 그 사람 자리로. 오른쪽 위 SOS 단추는 가리지 않는다 */
export default function NewsBanner({ e, member, groupName, onOpen, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, SHOW);
    return () => clearTimeout(t);
  }, [e.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div role="status" className="news pointer-events-auto flex items-center rounded-[24px] text-ink">
      <button type="button" onClick={onOpen} aria-label={`${e.nickname}, ${newsLine(e)}. ${e.type === 'msg' ? '답장하기' : '지도에서 보기'}`} className="flex min-h-[64px] min-w-0 flex-1 items-center gap-2.5 py-2 pl-2.5 text-left">
        {member ? <Avatar member={member} size={46} /> : <span className="grid size-[46px] shrink-0 place-items-center rounded-full bg-tint"><Users size={22} /></span>}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] leading-[18px] font-semibold text-muted"><b className="text-ink">{e.nickname}</b> {e.type === 'msg' && e.to ? '나에게, ' : ''}{agoLabel(e.at, Date.now())}{groupName ? `, ${groupName}` : ''}</span>
          <span className="line-clamp-2 text-[17px] leading-[22px] font-bold break-words"><EmojiText>{newsLine(e)}</EmojiText></span>
        </span>
      </button>
      <button type="button" aria-label="닫기" onClick={onClose} className="grid size-11 shrink-0 place-items-center text-muted"><X size={17} /></button>
    </div>
  );
}
