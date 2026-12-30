import { BookmarkPlus, CircleOff, Clock, Globe, Navigation, Pencil, Phone, Search, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MAP_ICONS } from '../mapIcons.data.js';
import { distanceM } from '../services/geo.js';
import { travelMinutes } from '../services/insights.js';
import { POI_KIND, poiFacts, poiStory } from '../services/poi.js';
import { distanceLabel } from '../services/time.js';
import { IconButton } from './ui.jsx';

const act = 'flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-card text-[13px] font-bold';
const out = { target: '_blank', rel: 'noopener noreferrer' };

function Badge({ poi }) {
  if (poi.icon) return <img src={`./shops/${poi.icon}.webp`} alt="" className="size-14 shrink-0 rounded-full" />;
  const { color, node } = MAP_ICONS[poi.kind] || MAP_ICONS.shop;
  return (
    <span className="grid size-14 shrink-0 place-items-center rounded-full" style={{ background: color }}>
      <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {node.map(([Tag, a], i) => <Tag key={i} {...a} />)}
      </svg>
    </span>
  );
}

/** 지도에서 관광지·식당·호텔이나 우리 가게를 눌렀을 때. 지도는 위에 그대로 보인다 */
export default function PoiPanel({ poi, me, onSave, onAsk, onGone, onEdit, onClose }) {
  const own = Boolean(poi.icon); // 우리 가게는 정보를 이미 갖고 있다
  const [got, setGot] = useState(null);
  const [story, setStory] = useState(poi.about ? { text: poi.about } : null);
  useEffect(() => {
    let live = true;
    if (!own) poiStory(poi).then((s) => live && setStory(s)).catch(() => {});
    if (!own) poiFacts(poi).then((f) => live && setGot(f)).catch(() => live && setGot({}));
    return () => { live = false; };
  }, [poi, own]);
  const info = own ? poi : got || {};
  const away = me ? distanceM(me, poi) : 0;
  const t = away > 100 && away < 200_000 ? travelMinutes(away) : null;
  const find = [info.address?.split(' ')[0], poi.name].filter(Boolean).join(' ');
  return (
    <section aria-label={`${poi.name} 안내`} className="sheet-in pointer-events-auto mx-2 rounded-[28px] bg-card px-4 pt-3 pb-4 shadow-xl shadow-deep/25">
      <div className="flex items-center gap-3">
        <Badge poi={poi} />
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 text-xl leading-6 font-bold">{poi.name}</h2>
          <p className="truncate text-[13px] font-semibold text-muted">{own ? '우리 가게' : poi.pin ? '우리가 표시한 곳' : POI_KIND[poi.kind]?.[0]}{info.address ? `, ${info.address}` : !own && !got ? ', 주소 찾는 중' : ''}</p>
        </div>
        <IconButton label="닫기" onClick={onClose} className="!bg-paper"><X size={20} /></IconButton>
      </div>
      {story && (
        <p className="mt-2.5 text-[15px] leading-[22px]">{story.text}{story.url && <> <a href={story.url} {...out} className="text-[13px] font-semibold whitespace-nowrap text-brand underline underline-offset-2">위키백과</a></>}</p>
      )}
      {(t || info.hours || info.tel) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-card bg-tint px-3 py-2 text-[13px] font-bold">
          {t && <span>나와 <span className="font-number text-[17px]">{distanceLabel(away)}</span>{t.walk <= 30 ? `, 걸어서 ${t.walk}분` : `, 차로 약 ${t.car}분`}</span>}
          {info.tel && <span className="font-number text-[17px]">{info.tel}</span>}
          {info.hours && <span className="flex items-center gap-1"><Clock size={15} />{info.hours}</span>}
        </div>
      )}
      <div className="mt-2 flex gap-1.5">
        {info.tel && <a href={`tel:${info.tel}`} className={`${act} bg-accent text-ink`}><Phone size={19} fill="currentColor" />전화</a>}
        <a href={`https://map.kakao.com/link/to/${encodeURIComponent(poi.name.replace(/,/g, ' '))},${poi.lat},${poi.lng}`} {...out} className={`${act} ${info.tel ? 'bg-tint' : 'bg-accent'} text-ink`}><Navigation size={19} />길찾기</a>
        {!own && <a href={`https://map.naver.com/p/search/${encodeURIComponent(find)}`} {...out} className={`${act} bg-tint text-ink`}><Search size={19} />사진·리뷰</a>}
        {info.web && <a href={info.web} {...out} className={`${act} bg-tint text-ink`}><Globe size={19} />홈페이지</a>}
      </div>
      {!own && (
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          <button type="button" onClick={onAsk} className="flex min-h-12 items-center justify-center gap-1.5 rounded-card bg-deep px-2 font-bold text-white"><Send size={17} />여기 어때? 보내기</button>
          <button type="button" onClick={poi.pin ? onEdit : onSave} className="flex min-h-12 items-center justify-center gap-1.5 rounded-card bg-paper px-2 font-bold">{poi.pin ? <><Pencil size={17} />고치기·빼기</> : <><BookmarkPlus size={18} />우리 장소로 저장</>}</button>
        </div>
      )}
      {!own && !poi.pin && poi.raw && onGone && (
        <button type="button" onClick={onGone} className="mx-auto mt-1.5 flex min-h-11 items-center gap-1.5 px-3 text-[13px] font-semibold text-muted"><CircleOff size={15} />없어진 곳이에요</button>
      )}
    </section>
  );
}
