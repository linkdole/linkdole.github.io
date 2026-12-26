const nums = (v) => String(v).replace(/^v/, '').split('.').map(Number);
/** '7.10' 이 '7.9' 보다 새것인지 */
export function isNewer(there, here) {
  const [a, b] = [nums(there), nums(here)];
  if (a.some(Number.isNaN)) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  return false;
}
