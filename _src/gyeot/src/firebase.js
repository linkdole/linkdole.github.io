// ┌──────────────────────────────────────────────────────────────┐
// │ Firebase 키 넣는 곳                                            │
// │ 방법 1) .env.example 을 .env 로 복사하고 값 채우기 (추천)        │
// │ 방법 2) 아래 '' 안에 값을 바로 붙여 넣기                         │
// │ 키를 넣기 전에는 자동으로 '체험 모드'(가상 가족)로 열린다.          │
// └──────────────────────────────────────────────────────────────┘
import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

const env = import.meta.env;

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyDcsZxQZ-1A1GDTO63yS0VLyNBasnLEyKI',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'gyeot-ecb4e.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'gyeot-ecb4e',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'gyeot-ecb4e.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '303613009273',
  appId: env.VITE_FIREBASE_APP_ID || '1:303613009273:web:2b14f03d224227eb3aa3a8',
};

// 주소 뒤에 ?demo=1 을 붙이면 실제 저장소 대신 가상 가족으로 열린다
const wantsDemo = typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');
export const isFirebaseConfigured = !wantsDemo && Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let cached = null;
export function getFirebase() {
  if (cached) return cached;
  const app = initializeApp(firebaseConfig);
  // initializeAuth 를 직접 쓰는 이유: Capacitor(iOS) 안에서 getAuth 가 멈추는 문제를 피하기 위해
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (env.VITE_USE_EMULATOR === '1') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  cached = { app, auth, db };
  return cached;
}
