# 안부 콕 알림 서버

앱이 닫혀 있어도 가족 휴대폰에 알림을 보내는 작은 서버입니다. Cloudflare 무료 요금제로 돌아갑니다. 따로 넣을 비밀값은 없습니다(알림 서명 열쇠는 처음 켜질 때 스스로 만듭니다).

## Cloudflare 에 올리기
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/linkdole/linkdole.github.io/tree/main/_src/anbukok-server)

1. 단추를 누르고 Cloudflare 에 로그인합니다.
2. 이름은 `anbukok-server` 그대로 두고 배포를 누릅니다.
3. 나온 주소(`https://anbukok-server.….workers.dev`)를 앱 `index.html` 맨 위 `SERVER_URL` 에 넣습니다.

## 저장하는 것
가족 방 코드, 호칭, 최근 신호 30개(누가·언제·종류, 최대 30일), 알림 받을 기기 주소, 초대 링크 확인값(7일). 전화번호와 위치는 받지 않습니다. 1년 동안 안 쓴 방은 스스로 지웁니다.
