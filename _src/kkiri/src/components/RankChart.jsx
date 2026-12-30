import { Avatar } from './ui.jsx';

const MEDAL = ['gold', 'silver', 'bronze'];

/** 이번 달 순위: 둥근 얼굴, 순위 메달, 잡은 수 알약 */
export default function RankChart({ rank, month }) {
  const place = (r) => rank.filter((x) => x.n > r.n || (x.n === r.n && x.rares > r.rares)).length;
  return (
    <section className="rank3d rounded-card pt-3 pb-3.5 text-white">
      <div className="flex items-center justify-between px-4">
        <h3 className="text-[15px] leading-5 font-bold">{month}월에 잡은 몬스터</h3>
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-white/85"><img src="./rank/coffee.webp" alt="" className="h-6 w-auto" />1등에게 커피 한 잔</span>
      </div>
      <ul className="no-scrollbar rank-row mt-1.5 flex items-start overflow-x-auto px-1">
        {rank.map((r) => {
          const at = place(r);
          const won = r.n > 0 && at < 3;
          return (
            <li key={r.m.id} aria-label={`${r.m.nickname} ${r.n ? `${at + 1}등, ` : ''}${r.n}마리, 희귀 ${r.rares}마리`} className={`flex ${rank.length > 5 ? "min-w-[57px]" : "min-w-[66px]"} flex-1 flex-col items-center`}>
              <span className={`rank-face ${won ? MEDAL[at] : ''}`}><Avatar member={r.m} size={48} />{won && <img src={`./rank/${MEDAL[at]}.webp`} alt="" />}</span>
              <span className={`mt-1.5 line-clamp-2 text-center ${rank.length > 5 ? "text-[12px]" : "text-[13px]"} leading-[17px] font-bold tracking-[-0.02em]`}>{r.m.nickname}</span>
              <span className={`rank-pill mt-1.5 ${r.n ? '' : 'none'}`}>{r.n}{r.rares > 0 && <><img src="./rank/star.webp" alt="" />{r.rares}</>}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
