import { Avatar } from './ui.jsx';

const today = () => { const d = new Date(); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`; };

/** 엽서 모양 초대장. 가족 얼굴 옆에 받는 사람의 빈자리를 그려 둔다. 받는 화면(server/src/invite.js)도 같은 모양이다 */
export default function InviteCard({ group, from, to, members = [], small }) {
  const faces = members.slice(0, 4);
  return (
    <div className={`postcard ${small ? 'small' : ''}`}>
      <div className="postcard-in">
        <div className="postcard-stamp"><img src="./invite-cat.webp" alt="" /><b>끼리 우표</b></div>
        <div className="postcard-mark" aria-hidden="true"><span>끼리 우체국</span><b>{today()}</b></div>
        <p className="postcard-to">{to ? `${to}에게` : '보고 싶은 너에게'}</p>
        <p className="postcard-text">‘{group}’ 지도에<br />네 자리를 비워 뒀어.<br />어서 들어와!</p>
        <div className="postcard-seats">
          {faces.map((m) => <Avatar key={m.id} member={m} size={small ? 34 : 44} />)}
          <span className="postcard-seat">{to ? to.slice(0, 3) : '너'}</span>
        </div>
        <p className="postcard-from">{from} 보냄</p>
      </div>
    </div>
  );
}
