import { cameraAhead } from '../services/roadLimit.js';
import { sectionNow, sectionPart } from '../services/section.js';

const Sign = ({ limit, fast, children }) => <span className="grid size-11 shrink-0 place-items-center rounded-full border-[5px] border-[#e0191f] bg-white text-[17px] font-extrabold tracking-tighter text-[#231c25]" style={fast ? { outline: '2px solid #fff' } : undefined}>{limit || children}</span>;
const km = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m / 50) * 50}m`);

/** 구간단속 안: 시작점부터의 평균 속도와 남은 거리. 끝나면 결과를 잠깐 보여 준다 */
function SectionCard({ v, className }) {
  const say = v.ended ? '구간단속 끝' : v.lost ? '구간단속, 위치 신호를 기다립니다' : '구간단속 중';
  return (
    <div role="status" aria-label={`${say}, 제한 속도 ${v.limit}${v.avg ? `, 평균 ${v.avg.toFixed(1)}` : ''}${v.ended ? '' : `, ${km(v.left)} 남음`}`} className={`relative overflow-hidden rounded-card border-2 border-white text-white ${v.over ? 'bg-[#e0191f]' : 'bg-[#231c25]'} ${className}`}>
      <div className="flex items-center gap-2.5 py-1.5 pr-4 pl-2">
        <Sign limit={v.limit} fast={v.over} />
        <span>
          <span className="block text-[12px] leading-4 font-bold">{say}</span>
          {v.avg ? <span className="block leading-7 whitespace-nowrap"><span className="mr-1 text-[14px] font-bold">평균</span><span className="font-number text-[26px]">{v.avg.toFixed(1)}</span></span>
            : <span className="block text-[14px] leading-5 font-bold">{v.ended ? '평균을 재지 못했습니다' : v.fresh ? '평균을 재기 시작했습니다' : '시작점을 못 봐서 평균은 안 나옵니다'}</span>}
        </span>
        {!v.ended && <span className="ml-1 border-l border-white/35 pl-3 text-[12px] leading-4 font-bold">남음<span className="block font-number text-[20px] leading-7 font-normal whitespace-nowrap">{km(v.left)}</span></span>}
      </div>
      {!v.ended && v.aim != null && <p className="px-3 pb-2 text-[14px] leading-5 font-bold">{v.aim ? `지금부터 ${v.aim} 아래로 가면 평균이 맞습니다` : '속도를 줄이세요. 평균을 넘었습니다'}</p>}
      {!v.ended && <span aria-hidden="true" className="absolute bottom-0 left-0 h-1 bg-white" style={{ width: `${Math.min(100, v.part * 100)}%` }} />}
    </div>
  );
}

/** 내가 차로 달릴 때 앞쪽 단속 카메라까지 남은 거리. 50m 씩 줄어들고, 카메라의 제한 속도를 넘으면 빨갛다 */
export default function CameraAhead({ loc, now, traps, className = '' }) {
  const found = cameraAhead(loc, now, traps);
  const v = sectionNow(now);
  const part = found && !found.family ? sectionPart(found, loc) : null;
  const cam = part === 'inside' ? null : found;
  const fast = cam && cam.limit > 0 && loc.speedKmh > cam.limit;
  const left = cam && Math.max(50, Math.round(cam.m / 50) * 50);
  const name = cam && (part === 'start' ? '구간단속 시작' : part === 'end' ? '구간단속 끝' : cam.trap ? '카메라 출몰지역' : '고정식 카메라 출몰');
  return (
    <>
      {v && <SectionCard v={v} className={className} />}
      {cam && (
        <div role="status" aria-label={`${left}미터 앞 ${name}${cam.limit ? `, 제한 속도 ${cam.limit}` : ''}`} className={`flex items-center gap-2.5 rounded-card border-2 border-white py-1.5 pr-4 pl-2 text-white ${fast ? 'bg-[#e0191f]' : 'bg-[#231c25]'} ${className}`}>
          <Sign limit={cam.limit} fast={fast}><span className="text-[12px]">{cam.trap ? '이동' : cam.family ? '고정' : '신호'}</span></Sign>
          <span><span className="block text-[12px] leading-4 font-bold">{name}</span><span className="block font-number text-[24px] leading-7">{left}<span className="ml-0.5 font-sans text-[14px] font-bold">m</span></span></span>
        </div>
      )}
    </>
  );
}
