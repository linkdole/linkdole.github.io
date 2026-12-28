import { useState } from 'react';
import { PRIVACY_URL } from '../config.js';

const KEY = 'kkiri.agree';
const had = () => { try { return Boolean(localStorage.getItem(KEY)); } catch { return false; } };

/** 처음 그룹을 만들거나 들어갈 때 한 번 받는 동의 */
export function useConsent() {
  const [before] = useState(had);
  const [ok, setOk] = useState(before);
  const box = before ? null : (
    <label className="flex cursor-pointer items-start gap-3 rounded-card bg-paper p-3">
      <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-brand" />
      <span className="text-[15px] leading-6 font-semibold">내 위치를 모아 이 그룹 사람들에게 보여 주는 데 동의합니다
        <span className="block text-[13px] leading-5 font-normal text-muted">언제든 설정에서 끄고 지울 수 있습니다. 만 14세 미만은 보호자와 함께 시작하세요. <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline">개인정보·위치정보 안내</a></span>
      </span>
    </label>
  );
  return { ok, box, keep: () => { try { localStorage.setItem(KEY, new Date().toISOString()); } catch { /* 다음에 다시 묻는다 */ } } };
}
