/** 대표님이 애플에서 받은 열쇠 파일을 고르는 화면 */
export const SETUP = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>끼리 알림 열쇠</title>
<style>body{margin:0;background:#f4efe4;color:#16262a;font:17px/1.6 -apple-system,"Apple SD Gothic Neo",sans-serif;word-break:keep-all}main{max-width:440px;margin:auto;padding:48px 20px}h1{font-size:26px;line-height:1.3;margin:0 0 12px}p{margin:0 0 20px}label{display:grid;place-items:center;min-height:120px;border-radius:24px;background:#0e5a60;color:#fff;font-weight:700;font-size:19px;cursor:pointer}label:focus-within{outline:3px solid #d9691f;outline-offset:3px}input{position:absolute;opacity:0;width:1px;height:1px}#out{margin-top:20px;font-weight:700;min-height:3em}#out.ok{color:#0e5a60}#out.no{color:#b3261e}</style>
<main><h1>애플에서 받은 열쇠 파일을 골라 주세요</h1><p>이름이 AuthKey로 시작하고 .p8로 끝나는 파일입니다. 이름을 바꾸지 말고 그대로 고르시면 됩니다.</p>
<label>열쇠 파일 고르기<input type="file" id="f"></label><p>메모장에 열려 있으면 메모장에서 Ctrl+A, Ctrl+C를 누르고 아래 칸에 Ctrl+V로 붙여 넣으세요. ‘BEGIN PRIVATE KEY’ 줄부터 ‘END PRIVATE KEY’ 줄까지 다 들어가야 합니다.</p>
<textarea id="t" rows="6" spellcheck="false" autocomplete="off" aria-label="열쇠 내용 붙여 넣기" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #c9bfae;border-radius:12px;font:14px/1.5 monospace;background:#fff;color:#16282b"></textarea>
<p hidden>열쇠 번호 <input id="k" value="95HZW854WR" maxlength="10" aria-label="열쇠 번호" style="width:9em;padding:8px;border:1px solid #c9bfae;border-radius:8px;font:16px monospace"></p>
<button id="go" type="button" style="width:100%;min-height:52px;border:0;border-radius:14px;background:#0e5a60;color:#fff;font:700 17px/1 inherit">붙여 넣은 열쇠 넣기</button><div id="out" role="status"></div></main>
<script>
const out=document.getElementById('out'),say=(t,c)=>{out.textContent=t;out.className=c||''};
const WHY={file:'열쇠 파일이 아닙니다. AuthKey로 시작하는 .p8 파일을 골라 주세요.',InvalidProviderToken:'애플이 이 열쇠를 인정하지 않습니다. 만들 때 Apple Push Notifications service(APNs)에 체크했는지 확인해 주세요. 방금 만들었다면 5분 뒤 다시 골라 주세요.',BadEnvironmentKeyInToken:'시험용(Sandbox) 열쇠입니다. Environment를 Sandbox & Production으로 다시 만들어 주세요.'};
document.getElementById('f').onchange=async(e)=>{const f=e.target.files[0];e.target.value='';if(!f)return;
const m=f.name.match(/AuthKey_([A-Z0-9]{10})/);if(!m||f.size>2000)return say(WHY.file,'no');
send(await f.text(),m[1])};
document.getElementById('go').onclick=()=>{const t=document.getElementById('t'),p=t.value.trim(),k=document.getElementById('k').value.trim().toUpperCase();
if(!/BEGIN PRIVATE KEY[\\s\\S]+END PRIVATE KEY/.test(p))return say('열쇠 내용이 다 들어오지 않았습니다. BEGIN 줄부터 END 줄까지 붙여 넣어 주세요.','no');
if(!/^[A-Z0-9]{10}$/.test(k))return say('열쇠 번호는 영문과 숫자 10자리입니다.','no');send(p,k)};
async function send(pem,kid){say('애플에 확인하는 중입니다.');
try{const r=await fetch('/setup',{method:'POST',body:JSON.stringify({pem,kid})});const j=await r.json();
if(j.ok)document.getElementById('t').value='';
j.ok?say('됐습니다. 이제 이 창과 메모장은 닫으셔도 됩니다. 저에게 “열쇠 넣었어”라고 알려 주세요.','ok'):say(WHY[j.why]||'넣지 못했습니다: '+j.why,'no')}catch{say('인터넷이 끊겼습니다. 다시 해 주세요.','no')}}
</script></html>`;
