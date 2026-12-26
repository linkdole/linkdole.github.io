import { isNative } from './runtime.js';

const scriptOf = (html) => html.match(/assets\/index-[\w-]+\.js/)?.[0];

/** 서버에 새 버전이 올라와 있으면 true. 확인할 수 없으면 false. */
export async function hasNewVersion() {
  if (isNative || !import.meta.env.PROD) return false;
  try {
    const res = await fetch('./', { cache: 'no-store' });
    const latest = res.ok && scriptOf(await res.text());
    return Boolean(latest) && latest !== scriptOf(document.documentElement.outerHTML);
  } catch {
    return false;
  }
}
