/* Cloudflare Worker — Gemini 키를 숨겨 주는 중계 서버
   필요한 값: 비밀값 GEMINI_API_KEY, 변수 ALLOW_ORIGIN (예: https://linkdole.github.io)
   ※ 주소 확인만으로는 작정한 도용까지 막지 못합니다. Google 쪽 하루 사용 한도도 꼭 걸어 두세요. */
const MODEL = "gemini-3.8-flash";
const MAX_BYTES = 4_000_000;

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin");
    const cors = { "Access-Control-Allow-Origin": env.ALLOW_ORIGIN, "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST", "Vary": "Origin" };
    if (origin !== env.ALLOW_ORIGIN) return new Response("forbidden", { status: 403 });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return new Response("method", { status: 405, headers: cors });
    const body = await req.text();
    if (body.length > MAX_BYTES) return new Response("too large", { status: 413, headers: cors });
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY }, body
    });
    return new Response(res.body, { status: res.status, headers: { ...cors, "Content-Type": "application/json" } });
  }
};
