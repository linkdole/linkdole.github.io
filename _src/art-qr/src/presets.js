// 그림 파일: public/icons/<이름>.png (384×384, 흰 스티커 테두리와 그림자 포함)
export const INDUSTRIES = [
  { id: 'cake', name: '케이크·디저트', icons: ['cake', 'slice', 'cupcake', 'candle', 'gift'], says: ['케이크 예약하기', '오늘의 디저트', 'OPEN!'] },
  { id: 'cafe', name: '카페·베이커리', icons: ['coffee', 'croissant', 'iced', 'bread'], says: ['메뉴 보기', '갓 구운 빵', 'COFFEE TIME'] },
  { id: 'food', name: '식당·요리', icons: ['ramen', 'sushi', 'pizza', 'chefhat', 'cutlery'], says: ['메뉴판 보기', '자리 예약하기', '오늘의 메뉴'] },
  { id: 'clean', name: '청소·홈케어', icons: ['broom', 'spray', 'soap', 'bucket', 'sparkle'], says: ['청소 문의하기', '견적 받기', '반짝반짝!'] },
  { id: 'beauty', name: '미용·네일', icons: ['scissors', 'lipstick', 'polish', 'barber', 'dryer'], says: ['예약은 여기', '시술 사진 보기', 'HELLO BEAUTY'] },
  { id: 'flower', name: '꽃집·플라워', icons: ['bouquet', 'plant', 'can', 'tulip'], says: ['꽃다발 주문하기', '오늘의 꽃', 'FLOWER'] },
  { id: 'pet', name: '반려동물', icons: ['dog', 'cat', 'paw', 'bowl', 'bone'], says: ['미용 예약하기', '같이 놀자!', '호텔 문의'] },
  { id: 'edu', name: '학원·교육', icons: ['book', 'pencil', 'gradcap', 'palette'], says: ['수강 상담하기', '시간표 보기', 'STUDY!'] },
  { id: 'fashion', name: '패션·의류', icons: ['dress', 'tshirt', 'bag', 'hanger', 'sneaker'], says: ['신상 보러 가기', '오늘의 코디', 'NEW IN'] },
  { id: 'mart', name: '마트·청과', icons: ['cart', 'apple', 'carrot', 'grocery'], says: ['오늘의 특가', '배달 주문하기', 'FRESH!'] },
  { id: 'interior', name: '인테리어·공방', icons: ['sofa', 'tools', 'roller', 'bulb'], says: ['시공 사진 보기', '체험 예약하기', '상담 문의'] },
  { id: 'medical', name: '의료·약국', icons: ['pill', 'tooth', 'firstaid', 'stetho'], says: ['진료 예약하기', '진료 시간 보기', '오시는 길'] },
  { id: 'move', name: '부동산·이사', icons: ['house', 'box', 'truck'], says: ['매물 보러 가기', '이사 견적 받기', '상담 문의'] },
  { id: 'car', name: '자동차·정비', icons: ['car', 'wrench', 'gas', 'bucket'], says: ['정비 예약하기', '세차 예약하기', '견적 문의'] },
]
export const ICON_NAMES = { cake: '케이크', slice: '조각 케이크', cupcake: '컵케이크', candle: '초', gift: '선물', coffee: '커피', croissant: '크루아상', iced: '아이스 음료', bread: '식빵', ramen: '국수', sushi: '초밥', pizza: '피자', chefhat: '요리사 모자', cutlery: '수저', broom: '빗자루', spray: '분무기', soap: '비누', bucket: '양동이', sparkle: '반짝이', scissors: '가위와 빗', lipstick: '립스틱', polish: '매니큐어', barber: '이발소 표시등', dryer: '드라이기', bouquet: '꽃다발', plant: '화분', can: '물뿌리개', tulip: '튤립', dog: '강아지', cat: '고양이', paw: '발바닥', bowl: '밥그릇', bone: '뼈다귀', book: '책', pencil: '연필', gradcap: '학사모', palette: '팔레트', dress: '원피스', tshirt: '티셔츠', bag: '쇼핑백', hanger: '옷걸이', sneaker: '운동화', cart: '장바구니 수레', apple: '사과', carrot: '당근', grocery: '장바구니', sofa: '소파', tools: '공구', roller: '페인트 롤러', bulb: '전구', pill: '알약', tooth: '치아', firstaid: '구급상자', stetho: '청진기', house: '집', box: '상자', truck: '트럭', car: '자동차', wrench: '렌치', gas: '주유기' }

// files: 글자마다 앞 글꼴부터 찾고, 없으면 다음 글꼴로 넘어간다
export const LETTERS = [
  { id: 'gaegu', name: '손글씨', note: '개구', kind: 'hand', files: ['gaegu', 'bagel'] },
  { id: 'melody', name: '손글씨', note: '하이멜로디', kind: 'hand', files: ['himelody', 'gaegu'] },
  { id: 'graffiti', name: '길거리 글씨', note: '그래피티 벌룬', kind: 'graffiti', files: ['bagel', 'gaegu'] },
  { id: 'marker', name: '마카·입간판', note: '굵은 마커펜', kind: 'marker', files: ['marker', 'dokdo', 'bagel'] },
]

// QR 색. 모두 밝은 판 위에서 충분히 진한 색만 둔다(연하면 스캔이 안 된다)
export const INKS = [
  { id: 'berry', name: '와인', ink: '#7A1032', accent: '#C21F4E' },
  { id: 'sunset', name: '벽돌', ink: '#6B2500', accent: '#C03F00' },
  { id: 'choco', name: '초콜릿', ink: '#3E1F10', accent: '#9A3F12' },
  { id: 'matcha', name: '숲', ink: '#23451A', accent: '#3C741C' },
  { id: 'grape', name: '포도', ink: '#43176B', accent: '#8A2A8C' },
  { id: 'ink', name: '먹과 빨강', ink: '#1E1B1A', accent: '#C8201C' },
]
// 배경 테마. panel: QR 판(항상 밝게) / field: 바깥 바탕 / paint·paint2: 벌룬 글씨의 위·아래 색
// night: 어두운 바탕이라 글씨를 밝게 쓰는 테마
export const THEMES = [
  { id: 'berry', name: '딸기우유', panel: '#FFF8F5', field: '#FFB3C3', paint: '#FFE95C', paint2: '#FF8A3D' },
  { id: 'sunset', name: '노을', panel: '#FFF9EE', field: '#FF9F45', paint: '#FFF27A', paint2: '#FF6F7D' },
  { id: 'choco', name: '초콜릿', panel: '#FFF5E6', field: '#7B4A2D', paint: '#FFE0A3', paint2: '#FF9A5A', night: '#FFEFD3', line: '#2A130A' },
  { id: 'matcha', name: '말차', panel: '#FBFCEE', field: '#AFD36F', paint: '#FFF27A', paint2: '#FFA94D' },
  { id: 'grape', name: '포도', panel: '#FCF7FF', field: '#CDA6EA', paint: '#FFE45C', paint2: '#FF86B3' },
  { id: 'ink', name: '밤거리', panel: '#FFFFFF', field: '#1E1B1A', paint: '#FFD84D', paint2: '#FF4B33', night: '#FFFFFF', line: '#FFFFFF' },
]

export const SHAPES = [
  { id: 'flow', name: '이어진' },
  { id: 'dot', name: '동글' },
  { id: 'square', name: '네모' },
]
export const PLACES = [
  { id: 'bottom', name: '아래' },
  { id: 'top', name: '위' },
  { id: 'inside', name: 'QR 안' },
]
// 큰 스티커를 어디에 둘지. sides: 문구 양옆, center: QR 가운데
export const LAYOUTS = [
  { id: 'three', name: '3개', sides: true, center: true },
  { id: 'sides', name: '양옆 2개', sides: true, center: false },
  { id: 'center', name: '가운데만', sides: false, center: true },
]
