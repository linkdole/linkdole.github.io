/** 지도에 늘 보이는 우리 가게. 공개된 사업장 주소와 대표 번호만 적는다 */
export const SHOPS = [
  { id: 'lc-jeju', about: '제주 청소 업체 링크클린의 제주시 사무실입니다. 2016년에 문을 열었고 집, 상가, 식당 청소와 특수청소를 합니다.', name: '링크클린 제주시점', icon: 'linkclean', lat: 33.492962, lng: 126.485391, address: '제주시 도령북길 2-3 제일상가 2층', tel: '064-763-4545', web: 'https://www.linkclean.co.kr' },
  { id: 'lc-seogwipo', about: '제주 청소 업체 링크클린의 서귀포 사무실입니다. 2016년에 문을 열었고 집, 상가, 식당 청소와 특수청소를 합니다.', name: '링크클린 서귀포점', icon: 'linkclean', lat: 33.254962, lng: 126.524953, address: '서귀포시 서호호근로 86-6', tel: '064-763-4545', web: 'https://www.linkclean.co.kr' },
  // 우리집과 같은 건물이라 얼굴·집 그림과 겹치지 않게 옆으로 비켜 그린다
  { id: 'ek', about: '서귀포의 여성기업 청소 업체입니다. 관공서와 회사 건물 청소, 입주청소를 합니다.', name: '이케이클린', icon: 'ekclean', lat: 33.251463, lng: 126.522547, side: 44, address: '서귀포시 서호남로 91', tel: '050-6744-1126', web: 'https://www.ekclean.co.kr' },
  { id: 'creamus', about: '부산 광안리에 있는 케이크와 디저트 가게입니다.', name: '크림어스', icon: 'creamus', lat: 35.155988, lng: 129.116953, address: '부산 수영구 광안로41번길 14 1층', tel: '0507-1302-1431', web: 'https://linkcleaning.github.io/creamus/' },
];
