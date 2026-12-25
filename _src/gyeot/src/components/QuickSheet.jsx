import { QUICK_MESSAGES } from '../config.js';
import { Sheet } from './ui.jsx';

export default function QuickSheet({ to, onSend, onClose }) {
  return (
    <Sheet title="빠른 한마디" onClose={onClose}>
      <p className="mb-3 text-muted">{to ? `${to.nickname}에게 알림이 갑니다. 이력은 그룹 모두가 봅니다.` : '그룹 모두에게 알림이 갑니다.'}</p>
      <div className="grid grid-cols-2 gap-2">
        {QUICK_MESSAGES.map((text) => (
          <button key={text} type="button" onClick={() => onSend(text)} className="min-h-16 rounded-card bg-tint text-lg font-bold">{text}</button>
        ))}
      </div>
    </Sheet>
  );
}
