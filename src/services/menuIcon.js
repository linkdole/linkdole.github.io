/** 먹는 가게는 이름으로 무엇을 파는지 알아보고 그림을 고른다. 상표 그림은 쓰지 않는다 */
const MENU = [
  ['burger', ['버거', '맥도날드', '롯데리아', '맘스터치', '써브웨이', '서브웨이']],
  ['chicken', ['치킨', '통닭', '닭강정', 'BBQ', 'BHC', 'bhc', 'KFC', '교촌', '굽네', '네네', '푸라닭', '처갓집', '페리카나', '멕시카나']],
  ['pizza', ['피자', '도미노', '파파존스', '피자헛']],
  ['ice', ['배스킨라빈스', '베스킨라빈스', '아이스크림', '젤라또', '젤라토', '설빙', '빙수']],
  ['donut', ['도넛', '도너츠', '던킨']],
  ['bread', ['파리바게', '뚜레쥬르', '베이커리', '제과', '빵집']],
  ['cafe', ['스타벅스', '이디야', '메가커피', '메가MGC', '컴포즈', '투썸', '빽다방', '할리스', '커피빈', '폴바셋', '카페', '커피']],
];
const FOODS = ['food', 'cafe', 'bread', 'shop', 'cart'];
export const menuIcon = (name, icon) => (FOODS.includes(icon) && MENU.find(([, words]) => words.some((w) => name.includes(w)))?.[0]) || icon;
/** 지도 규칙으로 쓴 같은 것 */
export const menuRule = (nameOf, classes, other) => ['case', ['!', ['match', ['get', 'class'], classes, true, false]], other, ...MENU.flatMap(([icon, words]) => [['any', ...words.map((w) => ['in', w, nameOf])], `poi-${icon}`]), other];
