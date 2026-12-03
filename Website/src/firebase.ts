/**
 * Google Analytics (through Firebase). Site analytics always run (they are not part of the cookie
 * choice, which only covers saving features), only on the live site, in browsers where Analytics can
 * run. Everything — the Firebase SDK and Google's gtag script — is downloaded only on the visitor's
 * first interaction or 8 s after the page loads, so it never slows the first paint or blocks taps.
 */
const firebaseConfig = {
  apiKey: 'AIzaSyD4IpOvft61a6kgoWk7zNiEtl-jMzbDT78',
  // On the live site, Google's sign-in page goes through our own domain (vercel.json forwards /__/auth/ to
  // Firebase), so it says "Sign in to notes.arpanadhikari7.com.np" and works where third-party storage is blocked.
  authDomain: typeof location !== 'undefined' && location.hostname === 'notes.arpanadhikari7.com.np' ? 'notes.arpanadhikari7.com.np' : 'web-counters.firebaseapp.com',
  databaseURL: 'https://web-counters-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'web-counters',
  storageBucket: 'web-counters.firebasestorage.app',
  messagingSenderId: '1028704805401',
  appId: '1:1028704805401:web:2c341e3da3a5815fa5c088',
  measurementId: 'G-NEN3E32N45',
};

/** The one Firebase app, shared by Analytics and sign-in (see account.ts); its code downloads on first use. */
export async function firebaseApp() {
  const { initializeApp, getApps } = await import('firebase/app');
  return getApps()[0] ?? initializeApp(firebaseConfig);
}

async function startAnalytics() {
  const [app, { getAnalytics, isSupported }] = await Promise.all([firebaseApp(), import('firebase/analytics')]);
  if (await isSupported()) getAnalytics(app);
}

// Starts on the visitor's first interaction (scroll, tap, key) or 8 s after the page loads, whichever
// comes first — so loading the page itself never waits on Google's scripts.
if (import.meta.env.PROD && typeof window !== 'undefined') {
  let started = false;
  const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
  const start = () => {
    if (started) return;
    started = true;
    events.forEach((e) => window.removeEventListener(e, start));
    void startAnalytics();
  };
  events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
  const afterLoad = () => setTimeout(start, 8000);
  if (document.readyState === 'complete') afterLoad();
  else window.addEventListener('load', afterLoad, { once: true });
}
