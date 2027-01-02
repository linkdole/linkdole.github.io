// 어느 칸을 가려도 되는지 계산하는 부분.
// H등급 QR은 데이터를 여러 '묶음(block)'으로 나누고, 묶음마다 고칠 수 있는 오류 수가 정해져 있다.
// 가린 칸을 전부 오류로 쳐도 묶음별 한도를 넘지 않게 예산을 관리한다.
import QRCode from 'qrcode'
import ECCode from 'qrcode/lib/core/error-correction-code'
import ECLevel from 'qrcode/lib/core/error-correction-level'
import Utils from 'qrcode/lib/core/utils'

export function makeQr(text, version) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'H', ...(version ? { version } : {}) })
  const { size: n, data, reservedBit } = qr.modules
  const v = qr.version

  const total = Utils.getSymbolTotalCodewords(v)
  const dataTotal = total - ECCode.getTotalCodewordsCount(v, ECLevel.H)
  const blocks = ECCode.getBlocksCount(v, ECLevel.H)
  const group1 = blocks - (total % blocks)
  const shortData = Math.floor(dataTotal / blocks)
  const ecPerBlock = Math.floor(total / blocks) - shortData
  const blockOf = (cw) =>
    cw >= dataTotal ? (cw - dataTotal) % blocks
      : cw < shortData * blocks ? cw % blocks
        : group1 + (cw - shortData * blocks)

  // QR 표준의 지그재그 순서로 칸 → 코드워드 번호
  const word = new Int32Array(n * n).fill(-1)
  let bit = 0, row = n - 1, step = -1
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--
    for (;;) {
      for (let c = 0; c < 2; c++) {
        const i = row * n + col - c
        if (!reservedBit[i]) {
          const cw = bit++ >> 3
          if (cw < total) word[i] = cw
        }
      }
      row += step
      if (row < 0 || row >= n) { row -= step; step = -step; break }
    }
  }
  return {
    n, version: v, blocks,
    fixable: Math.floor(ecPerBlock / 2),
    dark: (r, c) => r >= 0 && c >= 0 && r < n && c < n && !!data[r * n + c],
    reserved: (r, c) => !!reservedBit[r * n + c],
    word: (r, c) => word[r * n + c],
    blockOf,
  }
}
