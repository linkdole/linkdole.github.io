import { Avatar } from './ui.jsx';

const TALL = 118;
const MEDAL = ['gold', 'silver', 'bronze'];

/** 원기둥 한 칸. 위쪽 타원이 뚜껑이다 */
const Tube = ({ h, gold, children }) => <span className={`tube ${gold ? 'gold' : ''}`} style={{ height: h }}><i /><b>{children}</b></span>;

/** 이번 달 순위를 3D 기둥으로. 주황은 보통, 그 위의 금색은 희귀 (그림은 대표님이 제미나이로 만든 것) */
export default function RankChart({ rank, month }) {
  const top = Math.max(1, ...rank.map((r) => r.n));
  const place = (r) => rank.filter((x) => x.n > r.n || (x.n === r.n && x.rares > r.rares)).length;
  return (
    <section className="rank3d rounded-card px-2 pt-3 pb-3 text-white">
      <div className="flex items-center justify-between pr-1 pl-2">
        <h3 className="text-[19px] leading-6 font-extrabold">{month}월 1등에게<br />커피 한 잔</h3>
        <img src="./rank/coffee.webp" alt="" className="h-[74px] w-auto drop-shadow-[0_8px_8px_rgb(0_0_0/0.35)]" />
      </div>
      <ul className="no-scrollbar mt-1 flex overflow-x-auto">
        {rank.map((r) => {
          const at = place(r);
          const h = r.n ? 42 + (r.n / top) * (TALL - 42) : 0;
          const rare = r.rares ? Math.min(h - (r.n > r.rares ? 20 : 0), Math.max(24, (h * r.rares) / r.n)) : 0;
          return (
            <li key={r.m.id} aria-label={`${r.m.nickname} ${r.n}마리, 희귀 ${r.rares}마리`} className="flex min-w-[54px] flex-1 flex-col items-center justify-end">
              {r.n > 0 && at === 0 && <img src="./rank/crown.webp" alt="" className="relative z-10 -mb-2.5 h-8 w-auto" />}
              <Avatar member={r.m} size={42} />
              <span className="mt-0.5 mb-1.5 font-number text-[24px] leading-7">{r.n}</span>
              <span className="column" style={{ '--n': at }}>
                {rare > 0 && <Tube gold h={rare}><img src="./rank/star.webp" alt="" />{r.rares}</Tube>}
                {h - rare > 0 && <Tube h={h - rare}>{at < 3 && h - rare > 44 && <img src={`./rank/${MEDAL[at]}.webp`} alt="" className="medal" />}</Tube>}
                <span className="foot" />
              </span>
              <span className="mt-2 w-full truncate px-0.5 text-center text-[13px] leading-5 font-bold">{r.m.nickname}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-1.5 flex items-center justify-center gap-4 text-[13px] font-semibold"><span className="flex items-center gap-1.5"><i className="size-3 rounded-full bg-accent" />보통</span><span className="flex items-center gap-1"><img src="./rank/star.webp" alt="" className="size-[18px]" />희귀</span></p>
    </section>
  );
}
