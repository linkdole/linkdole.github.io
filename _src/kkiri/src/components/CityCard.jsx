import { Plane, TrainFront } from 'lucide-react';
import { Avatar } from './ui.jsx';

/** 가족이 다른 도시나 나라에 도착했을 때 뜨는 탑승권 모양 카드 */
export default function CityCard({ member, name, from, to, abroad }) {
  const Icon = abroad || [from, to].includes('제주') ? Plane : TrainFront;
  return (
    <div role="status" className="meet long pointer-events-none fixed inset-0 z-[2900] grid place-items-center px-5">
      <div className="ticket w-full max-w-[360px] overflow-hidden rounded-[28px] bg-card shadow-xl shadow-deep/40">
        <div className="flex items-center gap-3 bg-deep px-5 py-3.5 text-white">
          {member && <Avatar member={member} size={44} />}
          <p className="min-w-0 truncate text-[17px] font-bold">{name}, {to} 도착!</p>
        </div>
        <div className="relative px-5 pt-5 pb-6">
          <div className="flex items-end justify-between gap-3 text-center">
            <div className="min-w-0"><div className="text-[13px] font-semibold text-muted">출발</div><div className="truncate font-number text-[30px] leading-9">{from}</div></div>
            <div className="min-w-0"><div className="text-[13px] font-semibold text-muted">도착</div><div className="truncate font-number text-[30px] leading-9 text-accent">{to}</div></div>
          </div>
          <div aria-hidden="true" className="relative mt-4 h-7">
            <div className="absolute inset-x-0 top-1/2 border-t-[3px] border-dotted border-line" />
            <span className="ticket-plane absolute top-0 left-[calc(100%-32px)] bg-card px-0.5 text-accent"><Icon size={28} fill={Icon === Plane ? 'currentColor' : 'none'} className={Icon === Plane ? 'rotate-45' : ''} /></span>
          </div>
        </div>
      </div>
    </div>
  );
}
