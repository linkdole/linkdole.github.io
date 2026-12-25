import { isAndroid } from '../native/bridge.js';
import { alertOf, toggleWho, whoOf } from '../services/alerts.js';
import { Avatar, Toggle } from './ui.jsx';

const CHOICES = [['n', '도착 전'], ['i', '도착'], ['o', '출발']];

/** 이 장소에서 누구의 무엇을 알림으로 받을지. 나에게만 적용된다 */
export default function AlertPicker({ place, members, alerts, onChange }) {
  const alert = alertOf(alerts, place);
  return (
    <section className="mt-4 rounded-card bg-paper px-4 py-1">
      <Toggle label="알림 받기" hint="여기서 고른 알림은 나에게만 적용됩니다" checked={alert.on} onChange={(on) => onChange({ ...alert, on })} />
      {alert.on && (members.length ? (
        <>
          <ul>
            {members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 border-t border-line py-3">
                <Avatar member={m} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{m.nickname}</div>
                  <div role="group" aria-label={`${m.nickname} 알림`} className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {CHOICES.map(([k, label]) => {
                      const on = whoOf(alert, m.id).includes(k);
                      return (
                        <button key={k} type="button" aria-pressed={on} onClick={() => onChange(toggleWho(alert, m.id, k))}
                          className={`h-11 rounded-full text-sm font-bold ${on ? 'bg-brand text-white' : 'bg-card text-muted'}`}>{label}</button>
                      );
                    })}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className="border-t border-line py-3 text-[13px] leading-[19px] text-muted">
            ‘도착 전’은 1km 안으로 다가오면 알려 줍니다.{!isAndroid && ' 아이폰과 웹에서는 앱을 열어 둔 동안에만 알림이 뜹니다.'}
          </p>
        </>
      ) : <p className="border-t border-line py-3 text-sm text-muted">가족이 들어오면 사람마다 골라 켤 수 있습니다.</p>)}
    </section>
  );
}
