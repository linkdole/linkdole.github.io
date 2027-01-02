// 그림 파일: public/icons/<이름>.png (384×384, 흰 스티커 테두리와 그림자 포함)
export const INDUSTRIES = [
  { id: 'cake', ink: 'coral', name: '케이크·디저트', icons: ['cake', 'cupcake', 'candle', 'berry', 'berry2', 'gift', 'slice'], says: ['케이크 예약하기', '오늘의 디저트', 'OPEN!'] },
  { id: 'cafe', ink: 'brown', name: '카페·베이커리', icons: ['coffee', 'croissant', 'iced', 'bread'], says: ['메뉴 보기', '갓 구운 빵', 'COFFEE TIME'] },
  { id: 'food', ink: 'orange', name: '식당·요리', icons: ['ramen', 'sushi', 'pizza', 'chefhat', 'cutlery'], says: ['메뉴판 보기', '자리 예약하기', '오늘의 메뉴'] },
  { id: 'clean', ink: 'orange', name: '청소·홈케어', icons: ['broom', 'spray', 'soap', 'bucket', 'sparkle'], says: ['청소 문의하기', '견적 받기', '반짝반짝!'] },
  { id: 'beauty', ink: 'grape', name: '미용·네일', icons: ['scissors', 'lipstick', 'polish', 'barber', 'dryer'], says: ['예약은 여기', '시술 사진 보기', 'HELLO BEAUTY'] },
  { id: 'flower', ink: 'green', name: '꽃집·플라워', icons: ['bouquet', 'tulip', 'plant', 'flower', 'daisy', 'can'], says: ['꽃다발 주문하기', '오늘의 꽃', 'FLOWER'] },
  { id: 'pet', ink: 'brown', name: '반려동물', icons: ['dog', 'cat', 'paw', 'bowl', 'bone'], says: ['미용 예약하기', '같이 놀자!', '호텔 문의'] },
  { id: 'edu', ink: 'green', name: '학원·교육', icons: ['book', 'pencil', 'gradcap', 'palette'], says: ['수강 상담하기', '시간표 보기', 'STUDY!'] },
  { id: 'fashion', ink: 'coral', name: '패션·의류', icons: ['dress', 'tshirt', 'bag', 'hanger', 'sneaker'], says: ['신상 보러 가기', '오늘의 코디', 'NEW IN'] },
  { id: 'mart', ink: 'green', name: '마트·청과', icons: ['cart', 'apple', 'carrot', 'grocery'], says: ['오늘의 특가', '배달 주문하기', 'FRESH!'] },
  { id: 'interior', ink: 'brown', name: '인테리어·공방', icons: ['sofa', 'tools', 'roller', 'bulb'], says: ['시공 사진 보기', '체험 예약하기', '상담 문의'] },
  { id: 'medical', ink: 'coral', name: '의료·약국', icons: ['pill', 'tooth', 'firstaid', 'stetho'], says: ['진료 예약하기', '진료 시간 보기', '오시는 길'] },
  { id: 'move', ink: 'orange', name: '부동산·이사', icons: ['house', 'box', 'truck'], says: ['매물 보러 가기', '이사 견적 받기', '상담 문의'] },
  { id: 'car', ink: 'gold', name: '자동차·정비', icons: ['car', 'wrench', 'gas', 'bucket'], says: ['정비 예약하기', '세차 예약하기', '견적 문의'] },
]
export const ICON_NAMES = { cake: '케이크', slice: '조각 케이크', cupcake: '컵케이크', candle: '초', berry: '딸기', berry2: '딸기 둘째', flower: '분홍 꽃', daisy: '데이지', gift: '선물', coffee: '커피', croissant: '크루아상', iced: '아이스 음료', bread: '식빵', ramen: '국수', sushi: '초밥', pizza: '피자', chefhat: '요리사 모자', cutlery: '수저', broom: '빗자루', spray: '분무기', soap: '비누', bucket: '양동이', sparkle: '반짝이', scissors: '가위와 빗', lipstick: '립스틱', polish: '매니큐어', barber: '이발소 표시등', dryer: '드라이기', bouquet: '꽃다발', plant: '화분', can: '물뿌리개', tulip: '튤립', dog: '강아지', cat: '고양이', paw: '발바닥', bowl: '밥그릇', bone: '뼈다귀', book: '책', pencil: '연필', gradcap: '학사모', palette: '팔레트', dress: '원피스', tshirt: '티셔츠', bag: '쇼핑백', hanger: '옷걸이', sneaker: '운동화', cart: '장바구니 수레', apple: '사과', carrot: '당근', grocery: '장바구니', sofa: '소파', tools: '공구', roller: '페인트 롤러', bulb: '전구', pill: '알약', tooth: '치아', firstaid: '구급상자', stetho: '청진기', house: '집', box: '상자', truck: '트럭', car: '자동차', wrench: '렌치', gas: '주유기' }

// files: 글자마다 앞 글꼴부터 찾고, 없으면 다음 글꼴로 넘어간다
export const LETTERS = [
  { id: 'crayon', name: '어린이 손글씨', kind: 'crayon', files: ['jua', 'gaegu'] },
  { id: 'graffiti', name: '그래피티 (Graffiti)', kind: 'graffiti', files: ['bagel', 'gaegu'] },
  { id: 'marker', name: '마카 (Marker)', kind: 'marker', files: ['marker', 'dokdo', 'bagel'] },
  { id: 'melody', name: '부드러운 필기체', kind: 'hand', files: ['himelody', 'gaegu'] },
]

// 잉크 색. 단추(chip)는 연하게 보여 주지만 실제 점은 카메라가 읽을 수 있게 진하게 찍는다
// mix: 섞어 찍는 점 색 [밝은 쪽, 가운데, 어두운 쪽] / card: 파스텔 카드 바탕
const amber = ['#D39A3C', '#A96F12', '#855508'], rose = ['#E88A84', '#C64A4C', '#9F3238']
export const INKS = [
  { id: 'coral', name: '딸기', chip: '#F58B90', card: '#FDE6EA', ink: '#DB4658', light: '#F0808A', deep: '#B93047', mix: [], words: ['#DC5468', '#D9771A'] },
  { id: 'blue', name: '하늘', chip: '#7FB6EE', card: '#E6F0FB', ink: '#2F6FB5', light: '#6DA3DC', deep: '#1F5592', mix: [], words: ['#2F6FB5', '#D9771A'] },
  { id: 'gold', name: '꿀', chip: '#FBD566', card: '#FFF4D6', ink: '#A0690A', light: '#CF9A3A', deep: '#7C4F03', mix: [], words: ['#A0690A', '#C8502C'] },
  { id: 'green', name: '풀잎', chip: '#8FD197', card: '#E2F1E2', ink: '#3A7F43', light: '#70AE74', deep: '#28632F', mix: [rose, amber], words: ['#C64A4C', '#35753D'] },
  { id: 'grape', name: '포도', chip: '#C296E8', card: '#F1E7FA', ink: '#7E48B5', light: '#AC80D8', deep: '#623294', mix: [['#E58BB0', '#BF4A7E', '#99325F']], words: ['#7E48B5', '#BF4A7E'] },
  { id: 'orange', name: '주황', chip: '#F6A066', card: '#FFEBD6', ink: '#CF500F', light: '#EE8548', deep: '#A63C04', mix: [amber], words: ['#CF500F', '#9A5B08'] },
  { id: 'brown', name: '커피', chip: '#B98560', card: '#F8E6D0', ink: '#85502D', light: '#B57F58', deep: '#64371A', mix: [['#D39858', '#AB6420', '#874A10']], words: ['#74421F', '#A75D18'] },
]
