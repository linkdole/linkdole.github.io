/** 두 사람 사이에 오간 말만, 오래된 것부터. 상대가 모두에게 한 말도 함께 보여 준다 */
export const talkBetween = (events, me, you) => events
  .filter((e) => e.type === 'msg' && ((e.uid === me && e.to === you) || (e.uid === you && (!e.to || e.to === me))))
  .sort((a, b) => a.at - b.at).slice(-80);

/** 지금 대화 창을 열어 둔 상대. 그 사람과의 말은 창에 바로 보이므로 위쪽 알림 글을 띄우지 않는다 */
export const talking = { id: null };
