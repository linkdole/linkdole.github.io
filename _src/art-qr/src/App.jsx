import { useEffect, useMemo, useRef, useState } from 'react'
import { INDUSTRIES, LETTERS, THEMES, INKS, ICON_NAMES, SHAPES, PLACES, LAYOUTS } from './presets.js'
import { loadFont } from './lettering.js'
import { buildArt, loadIcon } from './art.js'
import { scanCheck, pngBlob, save } from './output.js'

const VERSION = 'v2'
const KEY = 'art-qr'
const START = { link: '', says: '케이크 예약하기', industry: 'cake', off: [], lettering: 'graffiti', theme: 'berry', ink: 'berry', place: 'bottom', layout: 'three', shape: 'flow', seed: 7 }
const byId = (list, id) => list.find((x) => x.id === id) ?? list[0]
const newSeed = () => Math.floor(Math.random() * 1e9)

function restore(saved) {
  let s = saved
  if (!s) try { s = JSON.parse(localStorage.getItem(KEY)) } catch { /* 저장소를 못 쓰는 환경 */ }
  return { ...START, ...(s ?? {}) }
}
// 'linkclean.co.kr' 처럼 적으면 휴대폰이 링크로 알아보게 https:// 를 붙인다
function normalize(raw) {
  const t = raw.trim()
  return /^([\w가-힣-]+\.)+[a-z가-힣]{2,}(:\d+)?([/?#]\S*)?$/i.test(t) ? `https://${t}` : t
}

const Pic = ({ name, className }) => <img src={`${import.meta.env.BASE_URL}icons/${name}.png`} alt="" loading="lazy" className={className} />
const Card = ({ title, aside, children }) => (
  <section className="rounded-[14px] bg-white p-4">
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <h2 className="text-[15px] font-bold">{title}</h2>
      {aside && <span className="text-[13px] text-muted">{aside}</span>}
    </div>
    {children}
  </section>
)
const pick = (on) => `rounded-[10px] border-2 transition-colors ${on ? 'border-brand bg-tint' : 'border-line bg-white hover:border-muted'}`
const Choices = ({ label, list, value, onChange }) => (
  <div>
    <p className="mb-1.5 text-[13px] font-semibold text-muted">{label}</p>
    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={label}>
      {list.map((x) => (
        <button key={x.id} type="button" aria-pressed={value === x.id} onClick={() => onChange(x.id)} className={`${pick(value === x.id)} min-h-11 px-1 text-[14px] font-semibold`}>{x.name}</button>
      ))}
    </div>
  </div>
)
const Swatch = ({ label, on, color, dot, onClick }) => (
  <button type="button" aria-label={label} title={label} aria-pressed={on} onClick={onClick}
    className={`grid h-12 place-items-center rounded-[10px] border-[3px] ${on ? 'border-brand' : 'border-transparent'}`} style={{ background: color, boxShadow: on ? 'inset 0 0 0 2px #fff' : 'none' }}>
    {dot && <span className="size-3.5 rounded-full border-2 border-white" style={{ background: dot }} />}
  </button>
)
const LETTER_CSS = { gaegu: 'Gaegu', melody: 'HiMelody', graffiti: 'Bagel', marker: 'Dokdo' }

export default function App({ saved }) {
  const [s, setS] = useState(() => restore(saved))
  const set = (patch) => { setMessage(''); setS((p) => ({ ...p, ...patch })) }
  const [art, setArt] = useState(null)
  const [state, setState] = useState('work') // work | ok | weak | error
  const [problem, setProblem] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const [retry, setRetry] = useState(0)
  const live = useRef(s)
  live.current = s

  const industry = byId(INDUSTRIES, s.industry)
  const theme = byId(THEMES, s.theme)
  const ink = byId(INKS, s.ink)
  const text = normalize(s.link)
  const sample = !text
  const addedHttps = text && text !== s.link.trim()

  useEffect(() => { window.claude?.hot?.snapshot?.(() => live.current) }, [])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* 무시 */ } }, [s])
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 300)
    addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])

  useEffect(() => {
    let dead = false
    setState('work')
    const timer = setTimeout(async () => {
      const lettering = byId(LETTERS, s.lettering)
      const emojis = industry.icons.filter((e) => !s.off.includes(e))
      let fonts, pictures
      try {
        const [f, p] = await Promise.all([Promise.all(lettering.files.map(loadFont)), Promise.all(emojis.map(loadIcon))])
        fonts = f
        pictures = Object.fromEntries(emojis.map((e, i) => [e, p[i]]))
      } catch {
        if (!dead) { setState('error'); setProblem('font') }
        return
      }
      const content = text || 'https://example.com'
      const make = (seed, layout) => buildArt({ text: content, says: s.says, lettering, fonts, theme, ink, emojis, pictures, layout, place: s.place, shape: s.shape, seed })
      try {
        // 읽히지 않는 배치가 나오면 다른 배치로, 그래도 안 되면 그림을 줄여 다시 시도
        const plans = [[0, s.layout], [1, s.layout], [2, s.layout], [3, 'sides'], [4, 'sides']]
        let last
        for (const [add, layout] of plans) {
          const a = make(s.seed + add, byId(LAYOUTS, layout))
          if (dead) return
          if (!last) { last = a; setArt(a) }
          const ok = await scanCheck(a, content)
          if (dead) return
          if (ok) { setArt(a); setState('ok'); return }
        }
        setState('weak')
      } catch (e) {
        if (dead) return
        setState('error')
        setProblem(/amount of data|too big|cannot contain/i.test(String(e?.message)) ? 'long' : 'draw')
      }
    }, 140)
    return () => { dead = true; clearTimeout(timer) }
  }, [s, text, retry]) // eslint-disable-line

  const ready = state === 'ok' && !sample && !saving
  const src = useMemo(() => (art ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.preview)}` : ''), [art])
  const name = `꾸밈QR-${(s.says.trim() || industry.name).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'qr'}`

  const download = async (kind) => {
    setSaving(kind); setMessage('')
    try {
      const blob = kind === 'png' ? await pngBlob(art) : new Blob([art.print], { type: 'image/svg+xml' })
      await save(`${name}.${kind}`, blob)
      setMessage(kind === 'png' ? 'PNG 저장을 시작했습니다.' : 'SVG 저장을 시작했습니다.')
    } catch (e) {
      setMessage(e?.message === 'unavailable' ? '이 화면에서는 저장할 수 없습니다.' : '저장이 안 됐습니다. 다시 눌러 주세요.')
    }
    setSaving('')
  }

  const status = state === 'error'
    ? ['bg-danger', problem === 'long' ? '내용이 너무 깁니다. 짧은 링크로 줄여 주세요.' : problem === 'font' ? '글씨체나 그림을 불러오지 못했습니다.' : '그리지 못했습니다. 내용을 바꿔 보세요.']
    : state === 'weak' ? ['bg-danger', '스캔 확인 안 됨. 다시 섞거나 가운데 스티커를 빼 주세요.']
      : state === 'work' ? ['bg-brand', '스캔 확인 중']
        : sample ? ['bg-brand', '예시 QR입니다. 링크를 넣어 주세요.']
          : ['bg-leaf', '스캔 확인 완료']

  const actions = (
    <div className="grid grid-cols-[1.25fr_1fr_1fr] gap-2">
      <button type="button" onClick={() => set({ seed: newSeed() })} className="min-h-12 rounded-full bg-ink px-2 text-[15px] font-bold text-white active:scale-[.98]">다시 섞기</button>
      <button type="button" disabled={!ready} onClick={() => download('png')} className="min-h-12 rounded-full bg-brand px-2 text-[15px] font-bold text-ink disabled:bg-line disabled:text-muted">{saving === 'png' ? '만드는 중' : 'PNG 저장'}</button>
      <button type="button" disabled={!ready} onClick={() => download('svg')} className="min-h-12 rounded-full border-2 border-brand bg-white px-2 text-[15px] font-bold disabled:border-line disabled:text-muted">{saving === 'svg' ? '만드는 중' : 'SVG 저장'}</button>
    </div>
  )

  return (
    <div className="mx-auto max-w-[1180px] px-3 pb-28 lg:px-6 lg:pb-10">
      <header className="flex items-baseline gap-2 py-3 lg:py-5">
        <h1 className="font-title text-[26px] leading-none lg:text-[34px]">꾸밈QR</h1>
        <p className="text-[14px] text-muted">우리 가게 그림 QR 만들기</p>
        <span className="ml-auto text-[10px] text-muted">{VERSION}</span>
      </header>

      <main className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-4">
        <div className="sticky top-0 z-10 -mx-3 bg-paper px-3 pb-2 lg:top-4 lg:mx-0 lg:px-0">
          <div className="overflow-hidden rounded-[22px] transition-colors" style={{ background: theme.field }}>
            <div className="relative flex h-[40svh] min-h-[250px] items-center justify-center lg:h-[min(calc(100vh-190px),640px)]">
              {src && <img src={src} alt={sample ? '예시 QR 코드' : `${s.says} QR 코드`} className={`h-full w-full object-contain ${sample ? 'opacity-60' : ''}`} />}
            </div>
          </div>
          <div className="mt-2 flex min-h-6 items-center gap-2 px-1 text-[14px]" aria-live="polite">
            <span className={`size-2.5 shrink-0 rounded-full ${status[0]}`} />
            <span className="font-semibold">{status[1]}</span>
            {problem === 'font' && state === 'error' && <button type="button" className="font-bold underline" onClick={() => setRetry((r) => r + 1)}>다시 불러오기</button>}
            {state === 'ok' && !sample && <span className="ml-auto whitespace-nowrap text-[13px] text-muted">인쇄 폭 {art.minCm}cm 이상</span>}
          </div>
          <div className="mt-3 hidden lg:block">{actions}<p className="mt-2 min-h-5 text-center text-[14px] text-muted" aria-live="polite">{message}</p></div>
        </div>

        <div className="grid gap-2">
          <Card title="링크 또는 텍스트">
            <input id="link" value={s.link} onChange={(e) => set({ link: e.target.value })} placeholder="예: 예약 페이지·인스타 주소" autoCapitalize="off" autoCorrect="off" spellCheck="false" maxLength={1000} aria-label="연결할 링크 또는 텍스트"
              className="h-12 w-full rounded-[10px] border-2 border-line px-3 text-[16px] placeholder:text-muted focus:border-brand focus:outline-none" />
            {addedHttps && <p className="mt-2 break-all text-[13px] text-muted">{text} 로 연결됩니다.</p>}
            {text.length > 90 && <p className="mt-2 text-[13px] text-muted">주소가 길수록 QR이 촘촘해집니다. 짧은 주소면 그림이 더 잘 보입니다.</p>}
          </Card>

          <Card title="업종" aside={industry.name}>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3" role="group" aria-label="업종">
              {INDUSTRIES.map((x) => (
                <button key={x.id} type="button" aria-pressed={s.industry === x.id} className={`${pick(s.industry === x.id)} flex min-h-12 items-center gap-1.5 px-2 text-left text-[14px] font-semibold`}
                  onClick={() => set({ industry: x.id, off: [], ...(INDUSTRIES.some((i) => i.says.includes(s.says)) ? { says: x.says[0] } : {}) })}><Pic name={x.icons[0]} className="size-8 shrink-0" />{x.name}</button>
              ))}
            </div>
            <p className="mt-3 mb-1.5 text-[13px] font-semibold text-muted">넣을 스티커 (누르면 빼고 넣기)</p>
            <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="사용할 그림">
              {industry.icons.map((e) => {
                const on = !s.off.includes(e)
                return <button key={e} type="button" aria-pressed={on} aria-label={ICON_NAMES[e]} onClick={() => set({ off: on ? [...s.off, e] : s.off.filter((x) => x !== e) })}
                  className={`grid h-16 place-items-center rounded-[10px] ${on ? 'bg-tint' : 'bg-paper'}`}><Pic name={e} className={`size-13 ${on ? '' : 'opacity-25 grayscale'}`} /></button>
              })}
            </div>
          </Card>

          <Card title="문구">
            <input id="says" value={s.says} onChange={(e) => set({ says: e.target.value })} maxLength={24} placeholder="비워 두면 그림만 들어갑니다" aria-label="QR에 넣을 짧은 문구"
              className="h-12 w-full rounded-[10px] border-2 border-line px-3 text-[16px] placeholder:text-muted focus:border-brand focus:outline-none" />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {industry.says.map((t) => <button key={t} type="button" onClick={() => set({ says: t })} className="min-h-11 rounded-full bg-paper px-3.5 text-[14px] hover:bg-line">{t}</button>)}
            </div>
            {art?.notes.map((t) => <p key={t} className="mt-2 text-[14px] text-danger">{t}</p>)}
            <div className="mt-3"><Choices label="문구 위치" list={PLACES} value={s.place} onChange={(place) => set({ place })} /></div>
          </Card>

          <Card title="글씨 스타일">
            <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="글씨 스타일">
              {LETTERS.map((x) => (
                <button key={x.id} type="button" aria-pressed={s.lettering === x.id} onClick={() => set({ lettering: x.id })} className={`${pick(s.lettering === x.id)} px-3 py-2 text-left`}>
                  <span className="block truncate text-[27px] leading-[1.3]" style={{ fontFamily: LETTER_CSS[x.id] }}>{s.says.trim() || '우리 가게'}</span>
                  <span className="text-[13px] text-muted">{x.name} · {x.note}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card title="색상" aside={`${theme.name} · ${ink.name}`}>
            <p className="mb-1.5 text-[13px] font-semibold text-muted">배경 테마</p>
            <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="배경 테마">
              {THEMES.map((t) => <Swatch key={t.id} label={t.name} on={s.theme === t.id} color={t.field} onClick={() => set({ theme: t.id, ink: t.id })} />)}
            </div>
            <p className="mt-3 mb-1.5 text-[13px] font-semibold text-muted">잉크 색 (QR·글씨)</p>
            <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="잉크 색">
              {INKS.map((t) => <Swatch key={t.id} label={t.name} on={s.ink === t.id} color={t.ink} dot={t.accent} onClick={() => set({ ink: t.id })} />)}
            </div>
          </Card>

          <Card title="모양">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <Choices label="스티커 배치" list={LAYOUTS} value={s.layout} onChange={(layout) => set({ layout })} />
              <Choices label="QR 점 모양" list={SHAPES} value={s.shape} onChange={(shape) => set({ shape })} />
            </div>
          </Card>
          <p className="px-1 py-2 text-[13px] leading-relaxed text-muted">입력한 내용은 이 기기 안에서만 처리됩니다. PNG는 가로 2400px, SVG는 QR과 글씨가 도형이라 크게 뽑아도 또렷하고, 3D 그림만 사진 방식으로 들어갑니다. 많이 찍기 전에는 한 장만 뽑아 휴대폰으로 확인해 주세요.</p>
        </div>
      </main>

      {scrolled && (
        <button type="button" aria-label="맨 위로" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed right-3 bottom-24 z-20 grid size-12 place-items-center rounded-[13px] border-[5px] border-ink bg-white lg:right-6 lg:bottom-6">
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true"><path d="M10 16V5M5 9.5 10 4.5l5 5" fill="none" stroke="#E8641B" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-3 pt-2.5 pb-3 lg:hidden">
        {message && <p className="mb-2 text-center text-[14px]" aria-live="polite">{message}</p>}
        {actions}
      </div>
    </div>
  )
}
