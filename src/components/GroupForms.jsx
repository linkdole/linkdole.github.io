import { useEffect, useState } from 'react';
import { cleanCode } from '../services/inviteCode.js';
import { useConsent } from './Consent.jsx';
import ProfileFields, { randomProfile } from './ProfileFields.jsx';
import { Button, TextField } from './ui.jsx';

function errorText(e) {
  if (e?.code === 'permission-denied') return '저장 권한이 없습니다. Firestore 규칙(firestore.rules)이 게시되었는지 확인해 주세요.';
  if (e?.code === 'unavailable') return '인터넷 연결을 확인하고 다시 눌러 주세요.';
  return e?.message || '처리하지 못했습니다. 다시 눌러 주세요.';
}

function useSubmit(run) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await run();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return { busy, error, submit };
}

const ErrorLine = ({ children }) => (children ? <p role="alert" className="text-sm font-semibold text-danger">{children}</p> : null);

export function CreateGroupForm({ store, uid, onDone }) {
  const [name, setName] = useState('');
  const [profile, setProfile] = useState(randomProfile);
  const consent = useConsent();
  const { busy, error, submit } = useSubmit(async () => {
    consent.keep();
    onDone(await store.createGroup(uid, name.trim(), { ...profile, nickname: profile.nickname.trim() }), true);
  });
  return (
    <form onSubmit={submit} className="space-y-4">
      <TextField label="그룹 이름" maxLength={20} placeholder="예: 우리 가족" value={name} onChange={(e) => setName(e.target.value)} />
      <ProfileFields value={profile} onChange={setProfile} />
      {consent.box}
      <ErrorLine>{error}</ErrorLine>
      <Button type="submit" className="w-full" disabled={busy || !consent.ok || !name.trim() || !profile.nickname.trim()}>
        {busy ? '만드는 중' : '그룹 만들기'}
      </Button>
    </form>
  );
}

export function JoinGroupForm({ store, uid, initialCode = '', initialName = '', onDone }) {
  const [code, setCode] = useState(cleanCode(initialCode));
  const [profile, setProfile] = useState(() => ({ ...randomProfile(), nickname: initialName }));
  const invited = cleanCode(initialCode).length === 6; // 초대장으로 왔으면 코드를 칠 필요가 없다
  const [found, setFound] = useState(null);
  useEffect(() => {
    setFound(null);
    if (code.length !== 6) return undefined;
    let live = true;
    store.findGroup(code).then((g) => live && setFound(g || { missing: true })).catch(() => {});
    return () => { live = false; };
  }, [code, store]);
  const consent = useConsent();
  const { busy, error, submit } = useSubmit(async () => {
    consent.keep();
    onDone(await store.joinGroup(uid, code, { ...profile, nickname: profile.nickname.trim() }));
  });
  return (
    <form onSubmit={submit} className="space-y-4">
      {invited && !found?.missing ? (
        <div className="flex items-center gap-3 rounded-sheet bg-deep py-2 pr-4 pl-3 text-white">
          <img src="./invite-cat.webp" alt="" className="size-20 shrink-0 object-contain" />
          <p className="text-[17px] leading-6 font-bold">{found?.name ? `‘${found.name}’에서 초대장이 왔습니다` : '초대장을 여는 중'}<span className="block text-[13px] leading-5 font-semibold text-[#F6B27C]">이름과 사진만 정하면 들어갑니다</span></p>
        </div>
      ) : <div>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-muted">초대 코드 6자리</span>
          <input
            value={code}
            onChange={(e) => setCode(cleanCode(e.target.value))}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-16 w-full rounded-card bg-paper text-center font-number text-3xl tracking-[0.3em]"
          />
        </label>
        {store.isDemo && !code && <button type="button" onClick={() => setCode('JEJU22')} className="mt-1.5 min-h-11 text-sm font-bold text-brand underline">체험용 코드 넣기 (JEJU22, 외갓집)</button>}
        <p aria-live="polite" className="mt-1.5 min-h-5 text-sm font-semibold">
          {found?.name && <span>‘{found.name}’ 그룹입니다</span>}
          {found?.missing && <span className="text-danger">{invited ? '방장이 초대 코드를 바꿔서 이 초대장은 쓸 수 없습니다. 초대장을 새로 보내 달라고 해 주세요' : '이 코드로 된 그룹이 없습니다'}</span>}
        </p>
      </div>}
      <ProfileFields value={profile} onChange={setProfile} />
      {consent.box}
      <ErrorLine>{error}</ErrorLine>
      <Button type="submit" className="w-full" disabled={busy || !consent.ok || code.length !== 6 || found?.missing || !profile.nickname.trim()}>
        {busy ? '들어가는 중' : '입장하기'}
      </Button>
    </form>
  );
}
