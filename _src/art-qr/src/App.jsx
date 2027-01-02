import { useEffect, useMemo, useRef, useState } from 'react'
import { INDUSTRIES, LETTERS, INKS, ICON_NAMES } from './presets.js'
import { loadFont } from './lettering.js'
import { loadIcon } from './art.js'
import { buildCandy, loadMask } from './candy.js'
import { scanCheck, pngBlob, mp4Blob, save } from './output.js'

const VERSION = 'v3'
const KEY = 'art-qr-3'
const HOME = 'https://linkdole.github.io/art-qr/'
const START = { link: '', says: '케이크 예약하기', industry: 'cake', off: [], lettering: 'crayon', ink: 'coral', white: true, doodles: true, seed: 0 }
const byId = (list, id) => list.find((x) => x.id === id) ?? list[0]

function restore() {
  let s = null
  try { s = JSON.parse(localStorage.getItem(KEY)) } catch { /* 저장소를 못 쓰는 환경 */ }
  return { ...START, ...(s ?? {}) }
}
// 'linkclean.co.kr' 처럼 적으면 휴대폰이 링크로 알아보게 https:// 를 붙인다
function normalize(raw) {
  const t = raw.trim()
  return /^([\w가-힣-]+\.)+[a-z가-힣]{2,}(:\d+)?([/?#]\S*)?$/i.test(t) ? `https://${t}` : t
}

const Icon = ({ d, className = 'size-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)
const I = {
  share: 'M12 15V3M8 6.5 12 3l4 3.5M7 10H5.5A1.5 1.5 0 0 0 4 11.5v8A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H17',
  tune: 'M3 6h11M18 6h3M3 12h3M10 12h11M3 18h11M18 18h3M14 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  shuffle: 'M3 7h3.5c5 0 5.500 10 10.500 10H21M3 17h3.500c1.800 0 3-1.300 4-2.900M13.500 9.900c1-1.600 2-2.900 3.800-2.900H21M18 4l3 3-3 3M18 14l3 3-3 3',
  back: 'M4 5v5h5M4.600 14.500A8 8 0 1 0 5.500 7.300L4 10M12 8v4.500l3 1.800',
}
const Pic = ({ name, className }) => <img src={`${import.meta.env.BASE_URL}icons/${name}.png`} alt="" loading="lazy" className={className} />
const Label = ({ children, ...p }) => <h2 className="mb-2 text-[15px] font-bold" {...p}>{children}</h2>
const chip = (on) => `flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] px-4 text-[15px] whitespace-nowrap ${on ? 'border-rose bg-blush font-bold' : 'border-line bg-white/50'}`
const field = 'h-12 w-full rounded-[10px] border-[1.5px] border-line bg-white px-3.5 text-[16px] placeholder:text-muted focus:border-rose focus:outline-none'
const Toggle = ({ label, on, onClick }) => (
  <button type="button" role="switch" aria-checked={on} onClick={onClick} className="flex min-h-11 w-full items-center justify-between text-[15px]">
    {label}<span className={`flex h-7 w-12 rounded-full p-0.5 transition-colors ${on ? 'justify-end bg-rose' : 'bg-line'}`}><span className="size-6 rounded-full bg-white" /></span>
  </button>
)

export default function App() {
  const [s, setS] = useState(restore)
  const [past, setPast] = useState([])
  const [art, setArt] = useState(null)
  const [state, setState] = useState('work') // work | ok | weak | error
  const [problem, setProblem] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const [tune, setTune] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [retry, setRetry] = useState(0)
  const linkBox = useRef(null)
  const shown = useRef(null)
  const set = (patch) => { setMessage(''); setS((p) => ({ ...p, ...patch })) }

  const industry = byId(INDUSTRIES, s.industry)
  const ink = byId(INKS, s.ink)
  const text = normalize(s.link)
  const sample = !text

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* 무시 */ } }, [s])
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 260)
    addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])

  useEffect(() => {
    let dead = false
    setState('work')
    const timer = setTimeout(async () => {
      const lettering = byId(LETTERS, s.lettering)
      const emojis = industry.icons.filter((e) => !s.off.includes(e))
      let fonts, pictures, masks
      try {
        const [f, p] = await Promise.all([Promise.all(lettering.files.map(loadFont)), Promise.all(emojis.map(loadIcon))])
        const m = await Promise.all(emojis.map((e, i) => loadMask(e, p[i])))
        fonts = f
        pictures = Object.fromEntries(emojis.map((e, i) => [e, p[i]]))
        masks = Object.fromEntries(emojis.map((e, i) => [e, m[i]]))
      } catch {
        if (!dead) { setState('error'); setProblem('load') }
        return
      }
      const content = text || HOME
      try {
        // 시험을 통과한 배치만 보여 준다. 안 읽히면 가운데 그림은 그대로 두고 자리만 바꿔 다시
        for (let i = 0; i < 9; i++) {
          const seed = s.seed + i * emojis.length * 7919
          const a = buildCandy({ text: content, says: s.says, lettering, fonts, ink, emojis, pictures, masks, white: s.white, doodles: s.doodles, seed })
          a.files = pictures
          if (dead) return
          if (!shown.current) { shown.current = a; setArt(a) }
          const ok = await scanCheck(a, content)
          if (dead) return
          if (ok) { shown.current = a; setArt(a); setState('ok'); return }
        }
        setState('weak')
      } catch (e) {
        if (dead) return
        setState('error')
        setProblem(/amount of data|too big|cannot contain/i.test(String(e?.message)) ? 'long' : 'draw')
      }
    }, 160)
    return () => { dead = true; clearTimeout(timer) }
  }, [s, text, retry]) // eslint-disable-line

  const src = useMemo(() => (art ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.preview)}` : ''), [art])
  const name = `아트QR-${(s.says.trim() || industry.name).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'qr'}`

  const act = async (kind) => {
    if (busy) return
    if (sample) { setMessage('먼저 링크를 넣어 주세요.'); linkBox.current?.focus(); return }
    if (state !== 'ok') { setMessage('스캔 확인이 끝나면 저장할 수 있습니다.'); return }
    setBusy(kind); setMessage('')
    try {
      if (kind === 'svg') { save(`${name}.svg`, new Blob([art.print], { type: 'image/svg+xml' })); setMessage('SVG를 저장했습니다.') }
      if (kind === 'png') { save(`${name}.png`, await pngBlob(art)); setMessage('PNG를 저장했습니다.') }
      if (kind === 'mp4') { save(`${name}.mp4`, await mp4Blob(art, art.files, (p) => setBusy(`mp4 ${Math.round(p * 100)}`))); setMessage('영상을 저장했습니다.') }
      if (kind === 'share') {
        const blob = await pngBlob(art), file = new File([blob], `${name}.png`, { type: 'image/png' })
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] })
        else { save(`${name}.png`, blob); setMessage('이 기기는 바로 공유가 안 돼 PNG로 저장했습니다.') }
      }
    } catch (e) {
      if (e?.name !== 'AbortError') setMessage(e?.message === 'novideo' ? '이 브라우저에서는 영상을 만들 수 없습니다. 크롬이나 사파리 최신 버전으로 열어 주세요.' : '저장이 안 됐습니다. 다시 눌러 주세요.')
    }
    setBusy('')
  }
  const tellFriends = async () => {
    try {
      if (navigator.share) await navigator.share({ title: '아트 QR 만들기', url: HOME })
      else { await navigator.clipboard.writeText(HOME); setMessage('앱 주소를 복사했습니다.') }
    } catch { /* 취소 */ }
  }

  const badge = state === 'error' ? ['bg-blush text-danger', problem === 'long' ? '내용이 너무 깁니다' : problem === 'load' ? '불러오기 실패' : '그리기 실패']
    : state === 'weak' ? ['bg-blush text-danger', '다시 섞어 주세요']
      : state === 'work' ? ['bg-chip text-muted', '스캔 확인 중']
        : sample ? ['bg-chip text-muted', '예시 QR · 링크를 넣어 주세요'] : ['bg-mint text-leaf', '✓ 스캔 가능']
  const saveBtn = 'min-h-12 rounded-[10px] border-[1.5px] border-line bg-white/60 text-[15px] font-bold active:bg-chip disabled:text-muted'

  return (
    <div className="mx-auto max-w-[460px] px-5 pb-10 lg:max-w-[1020px]">
      <header className="relative pt-5 pb-4 text-center">
        <h1 className="text-[25px] leading-tight font-bold">아트 QR 만들기</h1>
        <p className="text-[15px] text-muted">나만의 이모티콘 그림 QR</p>
        <p className={`mt-2 inline-block rounded-full px-3.5 py-1 text-[14px] font-bold ${badge[0]}`} role="status">{badge[1]}</p>
        {state === 'error' && problem === 'load' && <button type="button" className="ml-2 font-bold underline" onClick={() => setRetry((r) => r + 1)}>다시</button>}
        <div className="absolute top-4 right-0 flex">
          <button type="button" aria-label="앱 주소 보내기" onClick={tellFriends} className="grid size-11 place-items-center"><Icon d={I.share} /></button>
          <button type="button" aria-label="꾸미기 설정" aria-expanded={tune} onClick={() => setTune(!tune)} className={`grid size-11 place-items-center rounded-full ${tune ? 'bg-blush' : ''}`}><Icon d={I.tune} /></button>
        </div>
        <span className="absolute top-1 left-0 text-[9px] text-muted/70">{VERSION}</span>
      </header>

      <main className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          {tune && (
            <section className="rounded-[16px] bg-white p-4" aria-label="꾸미기 설정">
              <Label>넣을 그림</Label>
              <div className="grid grid-cols-5 gap-1.5">
                {industry.icons.map((e) => {
                  const on = !s.off.includes(e)
                  return <button key={e} type="button" aria-pressed={on} aria-label={ICON_NAMES[e]} onClick={() => set({ off: on ? [...s.off, e] : s.off.filter((x) => x !== e) })}
                    className={`grid h-15 place-items-center rounded-[10px] ${on ? 'bg-blush' : 'bg-cream'}`}><Pic name={e} className={`size-12 ${on ? '' : 'opacity-25 grayscale'}`} /></button>
                })}
              </div>
              <div className="mt-3 border-t border-line pt-2">
                <Toggle label="파스텔 바탕" on={!s.white} onClick={() => set({ white: !s.white })} />
                <Toggle label="크레용 낙서" on={s.doodles} onClick={() => set({ doodles: !s.doodles })} />
              </div>
            </section>
          )}
          <section>
            <Label>링크 또는 텍스트</Label>
            <input id="link" ref={linkBox} value={s.link} onChange={(e) => set({ link: e.target.value })} placeholder="예: 예약 페이지, 인스타, 홈페이지 주소" autoCapitalize="off" autoCorrect="off" spellCheck="false" maxLength={1000} aria-label="링크 또는 텍스트" className={field} />
            {text && text !== s.link.trim() && <p className="mt-1.5 text-[13px] break-all text-muted">{text} 로 연결됩니다.</p>}
            {text.length > 90 && <p className="mt-1.5 text-[13px] text-muted">주소가 길면 점이 촘촘해집니다. 짧은 주소가 더 예쁩니다.</p>}
          </section>
          <section>
            <Label>문구 입력</Label>
            <input id="says" value={s.says} onChange={(e) => set({ says: e.target.value })} maxLength={24} placeholder="예: 케이크 예약하기" aria-label="문구 입력" className={field} />
            {art?.notes.map((t) => <p key={t} className="mt-1.5 text-[13px] text-danger">{t}</p>)}
            <div className="mt-2 flex flex-wrap gap-2">
              {industry.says.map((t) => <button key={t} type="button" onClick={() => set({ says: t })} className="min-h-9 rounded-full bg-chip px-3.5 text-[14px] text-[#4A423C]">{t}</button>)}
            </div>
          </section>
          <section>
            <Label>업종 선택</Label>
            <div className="row -mx-5 px-5 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="업종 선택">
              {INDUSTRIES.map((x) => (
                <button key={x.id} type="button" aria-pressed={s.industry === x.id} className={`${chip(s.industry === x.id)} pl-2.5!`}
                  onClick={(e) => { e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); setPast([]); set({ industry: x.id, ink: x.ink, off: [], seed: 0, ...(INDUSTRIES.some((i) => i.says.includes(s.says)) ? { says: x.says[0] } : {}) }) }}><Pic name={x.icons[0]} className="size-7" />{x.name}</button>
              ))}
            </div>
          </section>
          <section>
            <Label>글씨 스타일</Label>
            <div className="row -mx-5 px-5 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="글씨 스타일">
              {LETTERS.map((x) => <button key={x.id} type="button" aria-pressed={s.lettering === x.id} onClick={() => set({ lettering: x.id })} className={chip(s.lettering === x.id)}>{x.name}</button>)}
            </div>
          </section>
        </div>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 lg:mt-0">
          <section>
            <div className="overflow-hidden rounded-[22px] shadow-[0_6px_22px_rgba(150,110,80,.16)]" style={{ background: s.white ? '#fff' : ink.card, aspectRatio: art ? 1 / art.ratio : 0.87 }}>
              {src && <img src={src} alt={sample ? '예시 QR 코드' : `${s.says} QR 코드`} className={`block w-full transition-opacity ${state === 'work' ? 'opacity-50' : ''}`} />}
            </div>
            <div className="mt-3.5 flex gap-3">
              <button type="button" onClick={() => { setPast((p) => [...p.slice(-19), s.seed]); set({ seed: Math.floor(Math.random() * 1e7) }) }} className="flex min-h-13 flex-1 items-center justify-center gap-2 rounded-[12px] bg-honey text-[17px] font-bold active:brightness-95"><Icon d={I.shuffle} />다시 섞기</button>
              <button type="button" aria-label="이전 모양으로" disabled={!past.length} onClick={() => { set({ seed: past[past.length - 1] }); setPast((p) => p.slice(0, -1)) }} className="grid size-13 place-items-center rounded-[12px] border-[1.5px] border-line bg-white/60 disabled:opacity-40"><Icon d={I.back} /></button>
            </div>
          </section>
          <section>
            <Label>잉크 색상</Label>
            <div className="-ml-1 flex flex-wrap gap-1" role="group" aria-label="잉크 색상">
              {INKS.map((t) => (
                <button key={t.id} type="button" aria-label={t.name} aria-pressed={s.ink === t.id} onClick={() => set({ ink: t.id })} className="grid size-11 place-items-center">
                  <span className="size-8 rounded-full" style={{ background: t.chip, border: `1.5px solid ${t.ink}99`, boxShadow: s.ink === t.id ? `inset 0 0 0 3px #fff, 0 0 0 1.5px ${t.ink}` : 'none' }} />
                </button>
              ))}
            </div>
          </section>
          <section>
            <Label>저장</Label>
            <div className="grid grid-cols-3 gap-2.5">
              <button type="button" disabled={!!busy} onClick={() => act('png')} className={saveBtn}>{busy === 'png' ? '저장 중' : 'PNG 저장'}</button>
              <button type="button" disabled={!!busy} onClick={() => act('svg')} className={saveBtn}>SVG 저장</button>
              <button type="button" disabled={!!busy} onClick={() => act('mp4')} className={saveBtn}>{busy.startsWith('mp4') ? `${busy.slice(4) || 0}%` : 'MP4 영상'}</button>
            </div>
            <button type="button" disabled={!!busy} onClick={() => act('share')} className={`${saveBtn} mt-2.5 w-full`}>{busy === 'share' ? '준비 중' : '공유하기'}</button>
            <p className="mt-2 min-h-5 text-center text-[14px] font-bold" role="status">{message}</p>
            <p className="text-[13px] leading-relaxed text-muted">{art && !sample ? `인쇄할 때는 폭 ${art.minCm}cm 이상으로 뽑아 주세요. ` : ''}많이 찍기 전에 한 장만 뽑아 휴대폰으로 확인해 주세요. 입력한 내용은 이 기기 밖으로 나가지 않습니다.</p>
          </section>
        </div>
      </main>

      {scrolled && (
        <button type="button" aria-label="맨 위로" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })} className="fixed right-4 bottom-5 z-20 size-12">
          <Pic name="cupcake" className="size-12" />
          <span className="absolute -top-1 left-1/2 grid size-5 -translate-x-1/2 place-items-center rounded-full bg-ink text-white"><Icon d="M12 19V6M6 11l6-6 6 6" className="size-3.5" /></span>
        </button>
      )}
    </div>
  )
}
