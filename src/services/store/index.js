import { isFirebaseConfigured } from '../../firebase.js';
import { withBlocks } from '../block.js';

/**
 * 저장소 선택. Firebase 키가 있으면 Firestore, 없으면 체험 모드.
 * 두 저장소는 같은 함수 이름을 가지므로 화면 코드는 어느 쪽인지 몰라도 된다.
 */
export async function openStore() {
  if (isFirebaseConfigured) return withBlocks((await import('./firestoreStore.js')).createFirestoreStore());
  return withBlocks((await import('./demoStore.js')).createDemoStore());
}
