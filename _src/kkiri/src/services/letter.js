/** 냥이가 쓰는 가정통신문: 최근 7일 기록을 읽고 두 사람 사이를 손글씨로 평한다 (순수 함수) */

/** 받침에 맞는 조사: 링크클린이 / 링크돌이가 */
export function josa(name, [withEnd, noEnd]) {
  const c = String(name).trim().at(-1)?.charCodeAt(0) - 0xac00;
  return `${name}${c >= 0 && c < 11172 && c % 28 ? withEnd : noEnd}`;
}

/** 두 사람이 주고받은 한마디·이모티콘. 모두에게 보낸 것도 센다. '❤️×12' 는 한 번으로 친다 */
export function countTalk(events, me, you) {
  const from = (a, b) => events.filter((e) => e.type === 'msg' && e.uid === a && (!e.to || e.to === b)).length;
  return { sent: from(me, you), got: from(you, me) };
}

const HOMEWORK = ['같이 밥 먹고 사진 남기기', '산책 30분 같이 하기', '커피 한잔 같이 하기', '안 가 본 동네 같이 가기', '맛있는 거 하나 사다 주기'];

/** minutes 가 null 이면 경로 기록이 없는 것 */
export function writeLetter({ me, you, minutes, spots, sent, got, week }) {
  const talk = sent + got;
  const say = [];
  if (minutes === null) say.push('같이 있던 기록이 아직 없다냥. 며칠만 기다려 달라냥.');
  else if (minutes < 10) say.push('이번 주에는 얼굴을 못 봤다냥. 보고 싶겠다냥.');
  else if (minutes < 180) say.push('잠깐씩만 만났다냥. 조금 아쉽다냥.');
  else if (minutes < 1800) say.push('꽤 붙어 다녔다냥. 보기 좋다냥.');
  else say.push('거의 붙어 살았다냥. 사이가 참 좋다냥.');
  if (spots.length) say.push(`‘${spots[0]}’에서 제일 오래 같이 있었다냥.`);
  if (!talk) say.push('한마디도 안 주고받았다냥. 손가락이 아픈 거냥?');
  else if (sent > got * 2 + 2) say.push(`${josa(me, ['이', '가'])} 말을 훨씬 많이 했다냥. ${you}도 답장 좀 하라냥.`);
  else if (got > sent * 2 + 2) say.push(`${josa(you, ['이', '가'])} 말을 훨씬 많이 했다냥. ${me}도 답장 좀 하라냥.`);
  else say.push('말도 사이좋게 주고받았다냥.');
  const score = (minutes >= 600 ? 2 : minutes >= 60 ? 1 : 0) + (talk >= 10 ? 2 : talk ? 1 : 0) + (spots.length > 1 ? 1 : 0);
  const homework = minutes !== null && minutes < 10 ? '전화 한 통 하기' : !talk ? '이모티콘 하나 보내기' : HOMEWORK[week % HOMEWORK.length];
  return { say, homework, stamp: score >= 4 ? ['참', '잘했어요'] : score >= 2 ? ['아주', '좋아요'] : ['조금 더', '놀아요'] };
}
/** 월요일마다 바뀌는 주 번호 */
export const weekNo = (ms) => { const d = new Date(ms); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400_000 + 3) / 7); };
