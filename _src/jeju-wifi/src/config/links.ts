// 주소가 생기면 null 자리에 'https://…' 를 넣으세요. null이면 버튼이 "준비 중"으로 표시됩니다.
export const PARTNER_LINKS: Record<'esim' | 'vpn', string | null> = {
  esim: null,
  vpn: null,
}

export const SISTER_APPS: Record<'toilet' | 'weather', string | null> = {
  toilet: 'https://linkcleaning.github.io/ddong-korea/',
  weather: 'https://linkcleaning.github.io/jeju/',
}
