# 이거 뭐야? 서버

사진을 Gemini 에게 읽히고, 어르신과 자녀 휴대폰을 이어 주는 작은 서버입니다. Cloudflare 무료 요금제로 돌아갑니다.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/linkdole/linkdole.github.io/tree/main/_src/igeo-server)

- 필요한 비밀값: `GEMINI_API_KEY` 하나 (결제가 켜진 유료 등급 키)
- 하루 장수는 `wrangler.jsonc` 의 `PER_PERSON`(한 사람), `PER_DAY`(전체)에서 바꿉니다.
- 저장하는 것: 가족 방 코드, 가족에게 보낸 사진과 풀이(7일), 알림 받을 기기 주소. 풀이만 한 사진은 저장하지 않습니다.
