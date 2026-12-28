/**
 * 차단과 나쁜 말 가리기. 저장소와 화면 사이에 끼워, 차단한 사람의 위치·말·사진이 이 폰에 아예 오지 않은 것처럼 만든다.
 * 누구를 차단했는지는 이 폰에만 적는다. 상대에게는 알리지 않는다.
 */
const KEY = 'kkiri.block';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let list = load(); // { 그룹: { uid: 이름 } }
const heard = new Set();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* 이번에만 */ } heard.forEach((f) => f()); };

export const blockedIn = (gid) => list[gid] || {};
export const onBlock = (f) => { heard.add(f); return () => heard.delete(f); };
export function block(gid, uid, name) { list = { ...list, [gid]: { ...list[gid], [uid]: name } }; save(); }
export function unblock(gid, uid) { const { [uid]: _, ...rest } = blockedIn(gid); list = { ...list, [gid]: rest }; save(); }

const BAD = /((?<![가-힣])시발(?![점역차])|씨발|ㅅㅂ|ㅆㅂ|병신|ㅂㅅ|개새끼|좆|존나(?!단)|지랄|니애미|느금마|창녀|\bfuck\w*|\bshit\w*|\bbitch\w*|\bcunt\w*|\bnigg\w+)/gi;
/** 욕설은 글자 수만큼 가린다 */
export const mild = (t) => (typeof t === 'string' ? t.replace(BAD, (w) => '○'.repeat(w.length)) : t);

const rows = (key) => (v, off) => v.filter((x) => !off[x[key]]);
const words = (v) => v.map((x) => (x.text || x.memo ? { ...x, ...(x.text && { text: mild(x.text) }), ...(x.memo && { memo: mild(x.memo) }) } : x));
const byUid = (v, off) => Object.fromEntries(Object.entries(v).filter(([id]) => !off[id]));
const RULES = {
  subscribeMembers: rows('id'),
  subscribeSos: rows('id'),
  subscribeEvents: (v, off) => words(rows('uid')(v, off)),
  subscribeAlbum: (v, off) => words(rows('uid')(v, off)),
  subscribePlaceMemories: (v, off) => words(rows('uid')(v, off)),
  subscribeLocations: byUid,
  subscribeVisited: byUid,
  subscribeNights: byUid,
};

export function withBlocks(store) {
  const out = Object.create(store);
  for (const [name, rule] of Object.entries(RULES)) {
    out[name] = (gid, ...args) => {
      const i = args.findIndex((a) => typeof a === 'function');
      const cb = args[i];
      let last;
      const tell = () => last !== undefined && cb(rule(last, blockedIn(gid)));
      const off = store[name](gid, ...args.slice(0, i), (v) => { last = v; tell(); }, ...args.slice(i + 1));
      const quiet = onBlock(tell);
      return () => { quiet(); off?.(); };
    };
  }
  return out;
}
