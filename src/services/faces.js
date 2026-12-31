/** 고를 수 있는 얼굴 (public/faces/faces.webp, 10×10. 만드는 법: scripts/faces.py) */
export const FACES_SRC = './faces/faces.webp';
const N = 10;
const CELL = 168;

const ELDER = [16, 17, 19, 21, 23, 29, 30, 36, 40, 44, 66, 89, 96];
const WOMEN = [5, 10, 13, 15, 18, 20, 22, 32, 37, 38, 47, 49, 52, 55, 56, 62, 65, 67, 69, 72, 75, 79, 81, 83, 87, 92, 95, 97];
const ALL = Array.from({ length: 99 }, (_, i) => i + 1);

export const FACE_TABS = [
  { id: 'all', label: '모두', faces: ALL },
  { id: 'men', label: '남자', faces: ALL.filter((n) => !WOMEN.includes(n) && !ELDER.includes(n)) },
  { id: 'women', label: '여자', faces: WOMEN },
  { id: 'elder', label: '어르신', faces: ELDER },
  { id: 'animal', label: '동물', faces: [] },
];

/** 큰 그림 한 장에서 n번째 얼굴만 보이게 */
export const faceStyle = (n) => ({
  backgroundImage: `url(${FACES_SRC})`,
  backgroundSize: `${N * 100}%`,
  backgroundPosition: `${(((n - 1) % N) / (N - 1)) * 100}% ${(Math.floor((n - 1) / N) / (N - 1)) * 100}%`,
});

/** 고른 얼굴을 프로필 사진과 같은 모양으로 만든다. 옛 버전을 쓰는 가족에게도 그대로 보인다 */
export async function facePhoto(n) {
  const img = new Image();
  img.src = FACES_SRC;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = CELL;
  c.height = CELL;
  c.getContext('2d').drawImage(img, ((n - 1) % N) * CELL, Math.floor((n - 1) / N) * CELL, CELL, CELL, 0, 0, CELL, CELL);
  return c.toDataURL('image/jpeg', 0.86);
}
