import { Phone, PhoneCall } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { cleanTel, readSosTel, saveSosTel, showTel } from '../services/sosTel.js';
import { clock } from '../services/time.js';
import { Button, Sheet, TextField } from './ui.jsx';

/** 한 번 누르면 묻고, 물음에 답해야 보내진다 */
export function SosButton({ onSend, isDemo }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button type="button" aria-label="SOS, 누르면 위험한지 한 번 묻습니다" onClick={() => { navigator.vibrate?.(30); setAsking(true); }}
        className="pointer-events-auto grid size-[52px] place-items-center rounded-full border-[3px] border-white bg-danger text-[15px] font-bold text-white shadow-lg shadow-deep/20">SOS</button>
      {asking && <SosAsk isDemo={isDemo} onSend={onSend} onClose={() => setAsking(false)} />}
    </>
  );
}

function SosAsk({ onSend, onClose, isDemo }) {
  const to = readSosTel();
  // 두 번 잇따라 잘못 눌러도 보내지지 않게 잠깐 기다린다
  const [ready, setReady] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 600); return () => clearTimeout(t); }, []);
  const go = (e) => {
    if (!ready || sent) { e.preventDefault(); return; }
    setSent(true);
    navigator.vibrate?.([200, 100, 200]);
    onSend();
    setTimeout(onClose, 400);   // 바로 닫으면 전화 링크가 사라져 전화가 안 걸린다
  };
  const yes = 'flex min-h-[72px] w-full items-center justify-center gap-2 rounded-card bg-danger px-4 text-xl font-bold text-white';
  return createPortal(
    <div className="fixed inset-0 z-[2200] grid place-items-center bg-deep/75 px-5" onClick={onClose}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="sos-q" aria-describedby="sos-d" onClick={(e) => e.stopPropagation()} className="sheet-in w-full max-w-sm rounded-sheet bg-card p-5 text-center text-ink">
        <h2 id="sos-q" className="text-[28px] leading-9 font-bold">위험하세요?</h2>
        <p id="sos-d" className="mt-1.5 mb-5 leading-6">가족 모두에게 지금 위치를 보냅니다.{to && <><br /><b>{to.name || '정해 둔 번호'} {showTel(to.tel)}</b> 전화도 겁니다.</>}</p>
        {to && !isDemo ? <a href={`tel:${to.tel}`} onClick={go} className={yes}><PhoneCall size={24} />네, 도와주세요</a> : <button type="button" onClick={go} className={yes}>네, 도와주세요</button>}
        <button type="button" onClick={onClose} className="mt-2.5 min-h-14 w-full rounded-card bg-tint text-[17px] font-bold">아니요, 잘못 눌렀어요</button>
        <p className="mt-3 text-[13px] text-muted">가족에게 알리는 기능입니다. 경찰·소방에는 연결되지 않으니 급하면 112·119에 전화하세요.</p>
        {!to && <p className="mt-1.5 text-[13px] text-muted">설정에서 번호를 정해 두면 전화도 바로 겁니다</p>}
        {to && isDemo && <p className="mt-3 text-[13px] text-muted">체험 모드라 전화는 걸리지 않습니다</p>}
      </div>
    </div>,
    document.body,
  );
}

/** 설정: SOS 때 전화할 번호 */
export function SosTelRow({ toast }) {
  const [to, setTo] = useState(readSosTel);
  const [form, setForm] = useState(null);
  const save = (v) => {
    if (!saveSosTel(v)) { toast('저장하지 못했습니다'); return; }
    setTo(v);
    setForm(null);
    toast(v ? 'SOS 전화번호를 정했습니다' : 'SOS 전화번호를 뺐습니다');
  };
  const tel = cleanTel(form?.tel);
  return (
    <>
      <button type="button" onClick={() => setForm(to || { name: '', tel: '' })} className="flex min-h-14 w-full items-center gap-3 py-3 text-left">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-danger text-[11px] font-bold text-white">SOS</span>
        <span className="min-w-0 flex-1"><span className="block font-semibold">SOS 때 전화할 번호</span><span className="block truncate text-[13px] text-muted">{to ? `${to.name ? `${to.name} ` : ''}${showTel(to.tel)}` : '아직 정하지 않았습니다'}</span></span>
        <span className="text-sm font-bold text-brand">{to ? '바꾸기' : '정하기'}</span>
      </button>
      {form && (
        <Sheet title="SOS 때 전화할 번호" onClose={() => setForm(null)}>
          <div className="space-y-3">
            <TextField label="누구" maxLength={12} placeholder="예: 아빠" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <TextField label="전화번호" type="tel" inputMode="tel" maxLength={20} placeholder="예: 010-1234-5678" value={form.tel} onChange={(e) => setForm({ ...form, tel: e.target.value })} />
          </div>
          <p className="mt-3 text-[13px] leading-5 text-muted">SOS를 누르고 ‘네, 도와주세요’를 누르면 가족에게 알리면서 이 번호로 전화합니다. 폰이 한 번 더 통화 단추를 보여 줄 수 있습니다. 번호는 이 폰에만 저장됩니다.</p>
          <Button className="mt-4 w-full" disabled={tel.length < 3} onClick={() => save({ name: form.name.trim(), tel })}>저장</Button>
          {to && <Button tone="soft" className="mt-2 w-full" onClick={() => save(null)}>번호 빼기</Button>}
        </Sheet>
      )}
    </>
  );
}

/** 내가 보낸 SOS 상태 */
export function MySosPanel({ sos, status, isDemo, onClear }) {
  const to = readSosTel();
  const line = status === 'sending' ? '보내는 중입니다' : status === 'queued' ? '아직 전송되지 않았습니다. 인터넷이 연결되면 바로 보냅니다.' : `${clock(sos.at)}에 그룹 전체로 보냈습니다`;
  return (
    <div role="alert" className="pointer-events-auto max-w-sm rounded-card bg-danger p-3 text-white">
      <p className="font-bold">SOS {line}</p>
      <p className="mt-0.5 text-[13px] leading-[18px]">
        {sos.lat == null ? '현재 위치는 아직 찾지 못했습니다. ' : '현재 위치를 함께 보냈습니다. '}
        {isDemo ? '체험 모드라 실제로 전송되지는 않습니다.' : '앱을 열어 둔 가족에게만 바로 뜨고, 112·119에는 신고되지 않습니다. 급하면 전화하세요.'}
      </p>
      {to && !isDemo && <a href={`tel:${to.tel}`} className="mt-2 flex h-11 items-center justify-center gap-1.5 rounded-full bg-white font-bold text-ink"><Phone size={15} /> {to.name || showTel(to.tel)}에게 전화</a>}
      <div className="mt-2 flex gap-2">
        <a href="tel:112" className="flex h-11 flex-1 items-center justify-center gap-1 rounded-full bg-white font-bold text-ink"><Phone size={15} /> 112</a>
        <a href="tel:119" className="flex h-11 flex-1 items-center justify-center gap-1 rounded-full bg-white font-bold text-ink"><Phone size={15} /> 119</a>
        <button type="button" onClick={onClear} className="h-11 flex-1 rounded-full border-2 border-white font-bold">해제</button>
      </div>
    </div>
  );
}

/** 다른 가족의 SOS. 어느 탭에 있든 맨 위에 뜬다 */
export function SosAlert({ sos, groupName, onShow, onAck }) {
  return (
    <div role="alert" className="pointer-events-auto rounded-card bg-danger p-4 text-white">
      <p className="text-lg font-bold">{sos.nickname} 긴급 호출</p>
      <p className="text-sm">{groupName}, {clock(sos.at)}{sos.lat == null && ', 위치를 아직 받지 못했습니다'}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={sos.lat == null} onClick={onShow} className="h-12 flex-1 rounded-full bg-white font-bold text-ink">위치 보기</button>
        <button type="button" onClick={onAck} className="h-12 flex-1 rounded-full border-2 border-white font-bold">확인했다고 알리기</button>
      </div>
    </div>
  );
}
