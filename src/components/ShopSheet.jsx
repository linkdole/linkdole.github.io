import { Globe, Navigation, Phone } from 'lucide-react';
import { Sheet } from './ui.jsx';

const act = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-card text-sm font-bold';

/** 지도에서 우리 가게를 눌렀을 때 */
export default function ShopSheet({ shop, onClose }) {
  return (
    <Sheet title={shop.name} onClose={onClose}>
      <div className="flex items-center gap-3">
        <img src={`./shops/${shop.icon}.webp`} alt="" className="size-16 shrink-0" />
        <div><p className="font-semibold">{shop.address}</p><p className="font-number text-xl">{shop.tel}</p></div>
      </div>
      <div className="mt-4 flex gap-2">
        <a href={`tel:${shop.tel}`} className={`${act} bg-accent text-ink`}><Phone size={20} fill="currentColor" />전화</a>
        <a href={`https://map.kakao.com/link/to/${encodeURIComponent(shop.name)},${shop.lat},${shop.lng}`} target="_blank" rel="noopener noreferrer" className={`${act} bg-tint text-ink`}><Navigation size={20} />길찾기</a>
        <a href={shop.web} target="_blank" rel="noopener noreferrer" className={`${act} bg-tint text-ink`}><Globe size={20} />홈페이지</a>
      </div>
    </Sheet>
  );
}
