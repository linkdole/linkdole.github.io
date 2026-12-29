import { cameraAhead } from '../services/roadLimit.js';

/** 내가 차로 달릴 때 앞쪽 단속 카메라까지 남은 거리. 50m 씩 줄어들고, 카메라의 제한 속도를 넘으면 빨갛다 */
export default function CameraAhead({ loc, now, className = '' }) {
  const cam = cameraAhead(loc, now);
  if (!cam) return null;
  const fast = cam.limit > 0 && loc.speedKmh > cam.limit;
  const left = Math.max(50, Math.round(cam.m / 50) * 50);
  return (
    <div role="status" aria-label={`${left}미터 앞 단속 카메라${cam.limit ? `, 제한 속도 ${cam.limit}` : ''}`} className={`flex items-center gap-2.5 rounded-card border-2 border-white py-1.5 pr-4 pl-2 text-white ${fast ? 'bg-[#e0191f]' : 'bg-[#16282b]'} ${className}`}>
      <span className="grid size-11 shrink-0 place-items-center rounded-full border-[5px] border-[#e0191f] bg-white text-[17px] font-extrabold tracking-tighter text-[#16282b]" style={fast ? { outline: '2px solid #fff' } : undefined}>{cam.limit || <span className="text-[12px]">신호</span>}</span>
      <span><span className="block text-[12px] leading-4 font-bold">앞에 단속 카메라</span><span className="block font-number text-[24px] leading-7">{left}<span className="ml-0.5 font-sans text-[14px] font-bold">m</span></span></span>
    </div>
  );
}
