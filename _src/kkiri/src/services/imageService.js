/**
 * 사진을 줄여서 Firestore 문서에 넣을 수 있는 크기로 만든다.
 * (Firebase Storage 는 유료 요금제 등록이 필요해 쓰지 않는다)
 * 캔버스로 다시 그리므로 사진 속 촬영 위치 같은 숨은 정보도 지워진다.
 */
async function decode(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

function draw(img, w, h, sx, sy, sw, sh) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  return c;
}

export function squareThumb(img, size = 112) {
  const side = Math.min(img.width, img.height);
  return draw(img, size, size, (img.width - side) / 2, (img.height - side) / 2, side, side).toDataURL('image/jpeg', 0.72);
}

/** 프로필 사진 (작은 정사각형 한 장) */
export async function prepareAvatar(file) {
  return squareThumb(await decode(file), 168);
}

export async function preparePhoto(file) {
  const img = await decode(file);
  for (const [max, q] of [[1080, 0.78], [900, 0.7], [720, 0.62], [560, 0.55]]) {
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const photo = draw(img, Math.round(img.width * k), Math.round(img.height * k), 0, 0, img.width, img.height).toDataURL('image/jpeg', q);
    if (photo.length < 260_000 || max === 560) return { photo, thumb: squareThumb(img) };
  }
  return null;
}
