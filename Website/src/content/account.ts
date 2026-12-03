import { useSyncExternalStore } from 'react';
import type { Auth, User } from 'firebase/auth';
import { firebaseApp } from '@/firebase';
import { navigate } from '@/content/router';

/**
 * Optional accounts (beta): Google sign-in through Firebase Authentication, with a small profile at
 * users/<uid> in the same Realtime Database as the visit counters. Nothing on the site needs an
 * account; every page stays public.
 *
 * Firebase's sign-in code is downloaded only when someone presses "Sign in", or on later visits by
 * someone who is signed in (remembered by a flag in localStorage), so other visitors download nothing.
 * The profile is read and written with single REST requests (no live connection), which keeps the
 * free plan's 100-connection limit out of the way. The database rules let each person read and
 * write only their own users/<uid> (see Website/README.md).
 */

const DB_URL = (import.meta.env.VITE_FIREBASE_DB_URL ?? '').replace(/\/+$/, '');
const FLAG = 'bece-notes:signed-in';

/** Pokhara University colleges that teach BE Computer Engineering. `key` is stored (and counted on /analytics). */
export const COLLEGES = [
  { key: 'ncit', name: 'Nepal College of Information Technology (NCIT)', place: 'Balkumari, Lalitpur' },
  { key: 'cosmos', name: 'Cosmos College of Management and Technology', place: 'Sitapaila, Kathmandu' },
  { key: 'gces', name: 'Gandaki College of Engineering and Science', place: 'Lamachaur, Pokhara' },
  { key: 'uesc', name: 'Universal Engineering and Science College', place: 'Chakupat, Lalitpur' },
  { key: 'nec', name: 'Nepal Engineering College (NEC)', place: 'Changunarayan, Bhaktapur' },
  { key: 'soe', name: 'School of Engineering, Pokhara University', place: 'Pokhara, Kaski' },
  { key: 'lec', name: 'Lumbini Engineering College', place: 'Bhalbari, Rupandehi' },
  { key: 'nast', name: 'National Academy of Science and Technology (Dhangadi Engineering College)', place: 'Dhangadhi, Kailali' },
  { key: 'rec', name: 'Rapti Engineering College', place: 'Ghorahi, Dang' },
  { key: 'utc', name: 'United Technical College', place: 'Bharatpur, Chitwan' },
  { key: 'mbma', name: 'Madan Bhandari Memorial Academy', place: 'Urlabari, Morang' },
  { key: 'pec', name: 'Pokhara Engineering College', place: 'Phirke, Pokhara' },
  { key: 'oxford', name: 'Oxford College of Engineering and Management', place: 'Gaindakot, Nawalpur' },
  { key: 'eec', name: 'Everest Engineering College', place: 'Sanepa, Lalitpur' },
  { key: 'other', name: 'Other college', place: '' },
] as const;
export type CollegeKey = (typeof COLLEGES)[number]['key'];
export const collegeName = (key: string | undefined, other?: string) =>
  key === 'other' ? other || 'Other college' : COLLEGES.find((c) => c.key === key)?.name ?? '';

/** Batch = the year (AD) someone started BECE, newest first. */
const THIS_YEAR = new Date().getFullYear();
export const BATCHES = Array.from({ length: THIS_YEAR - 2012 + 1 }, (_, i) => THIS_YEAR - i);

export interface Profile {
  name: string;
  batch?: number;
  college?: CollegeKey;
  /** The college's name when it isn't in the list. */
  collegeOther?: string;
  /** Activity marks (members.ts): the last day and month this person was counted as active, and the month their batch/college was counted. */
  lastActiveDay?: string;
  lastActiveMonth?: string;
  countedMonth?: string;
  semesterCountedMonth?: string;
  /** The semester they're in now ("1"–"8"): the home page shows its subjects. */
  semester?: string;
  /** Starred subjects: subject id → when it was starred. */
  favorites?: Record<string, number>;
  /** Starred files (notes and past papers): file key (fileIndex.ts) → when it was starred. */
  starredFiles?: Record<string, number>;
  /** Past papers marked solved: file key → when. */
  solved?: Record<string, number>;
  /** Past papers sent through /send-paper while signed in (SentPapers.tsx). */
  sent?: Record<string, SentPaper>;
  /** The last files opened (at most RECENT_FILES): file key → when. */
  recent?: Record<string, number>;
  /** The CGPA calculator's saved grades and choices (cgpaSync.ts), as the same text it keeps in the browser. */
  cgpa?: Record<string, string>;
  createdAt?: number;
}

export interface SentPaper { file: string; pr?: string; at: number }

export interface AccountUser { uid: string; name: string; email: string; photo: string | null }

export interface AccountState {
  /** "checking" while a remembered session or a sign-in is being confirmed. */
  status: 'signed-out' | 'checking' | 'signed-in';
  user: AccountUser | null;
  profile: Profile | null;
  error: string | null;
  /** The "Sign in to BECE Vault" window (SignInDialog.tsx) is open. */
  dialogOpen: boolean;
}

const readFlag = () => {
  try {
    return localStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
};
const writeFlag = (on: boolean) => {
  try {
    if (on) localStorage.setItem(FLAG, '1');
    else localStorage.removeItem(FLAG);
  } catch {
    // Storage blocked: the session is still kept by Firebase, it's just not loaded automatically.
  }
};

let state: AccountState = { status: 'signed-out', user: null, profile: null, error: null, dialogOpen: false };
const listeners = new Set<() => void>();
function set(next: Partial<AccountState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

let authPromise: Promise<Auth> | null = null;
let current: User | null = null;

/** Loads Firebase Auth once and follows the signed-in user from then on. */
function loadAuth(): Promise<Auth> {
  authPromise ??= (async () => {
    const [app, { getAuth, onAuthStateChanged }] = await Promise.all([firebaseApp(), import('firebase/auth')]);
    const auth = getAuth(app);
    onAuthStateChanged(auth, (user) => {
      current = user;
      if (!user) {
        writeFlag(false);
        set({ status: 'signed-out', user: null, profile: null });
        return;
      }
      writeFlag(true);
      set({ status: 'checking', user: { uid: user.uid, name: user.displayName ?? '', email: user.email ?? '', photo: user.photoURL }, error: null, dialogOpen: false });
      void loadProfile(user);
    });
    return auth;
  })();
  return authPromise;
}

/** users/<uid>(/path).json, signed with the person's ID token so the database rules know who it is. */
async function userUrl(user: User, path = '') {
  return `${DB_URL}/users/${user.uid}${path}.json?auth=${await user.getIdToken()}`;
}

/** A REST request on the signed-in person's own record. */
export async function userRequest(method: 'GET' | 'PUT' | 'PATCH' | 'DELETE', path = '', body?: unknown): Promise<unknown> {
  if (!current) throw new Error('Not signed in.');
  const res = await fetch(await userUrl(current, path), { method, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!res.ok) throw new Error(`Couldn't save to your account (HTTP ${res.status}).`);
  return res.json();
}

/** Hook for later steps (favourites, activity) to run once the profile is in. */
const onProfileLoaded: ((profile: Profile, isNew: boolean) => void)[] = [];
export const afterProfileLoaded = (fn: (profile: Profile, isNew: boolean) => void) => onProfileLoaded.push(fn);

async function loadProfile(user: User) {
  try {
    const saved = (await userRequest('GET')) as Profile | null;
    let profile = saved;
    const isNew = !saved;
    if (!profile) {
      profile = { name: user.displayName ?? '' };
      await userRequest('PATCH', '', { ...profile, createdAt: { '.sv': 'timestamp' } });
    }
    if (current !== user) return;
    set({ status: 'signed-in', profile });
    const starring = pendingFavorite !== null || pendingMark !== null;
    onProfileLoaded.forEach((fn) => fn(profile, isNew));
    // First sign-in: ask for the rest of the profile (unless they signed in to star a subject: stay there).
    if (isNew && !starring) navigate('/account');
  } catch (e) {
    if (current !== user) return;
    set({ status: 'signed-in', profile: { name: user.displayName ?? '' }, error: e instanceof Error ? e.message : String(e) });
  }
}

/**
 * Shows the "Sign in to BECE Vault" window, which says what an account adds before offering Google.
 * Sign-in's code starts downloading now, so Google's window opens straight away on "Continue".
 */
export function openSignIn() {
  set({ dialogOpen: true, error: null });
  void loadAuth().catch(() => {});
}

/** Closes that window; a star pressed while signed out is then forgotten. */
export function closeSignIn() {
  if (state.status !== 'signed-in') {
    pendingFavorite = null;
    pendingMark = null;
  }
  set({ dialogOpen: false });
}

/** Opens Google's sign-in window. */
export async function signIn() {
  set({ status: 'checking', error: null });
  try {
    const auth = await loadAuth();
    const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } = await import('firebase/auth');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      // Some in-app browsers block pop-ups: sign in on a full page instead.
      // The flag makes the page that Google returns to load sign-in and pick up the session.
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        writeFlag(true);
        return signInWithRedirect(auth, provider);
      }
      throw e;
    }
  } catch (e) {
    const code = (e as { code?: string }).code;
    const closed = code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request';
    pendingFavorite = null;
    pendingMark = null;
    set({ status: current ? 'signed-in' : 'signed-out', error: closed ? null : "Couldn't sign in. Please try again." });
  }
}

export async function signOut() {
  const auth = await loadAuth();
  const { signOut: firebaseSignOut } = await import('firebase/auth');
  await firebaseSignOut(auth);
}

/** Deletes the saved profile, then the account itself. */
export async function deleteAccount() {
  if (!current) return;
  const user = current;
  await userRequest('DELETE');
  const { deleteUser, GoogleAuthProvider, reauthenticateWithPopup } = await import('firebase/auth');
  try {
    await deleteUser(user);
  } catch (e) {
    // Deleting needs a recent sign-in: confirm with Google once more, then delete.
    if ((e as { code?: string }).code !== 'auth/requires-recent-login') throw e;
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
    await deleteUser(user);
  }
}

export function updateLocalProfile(change: Partial<Profile>) {
  if (state.profile) set({ profile: { ...state.profile, ...change } });
}

/** Hook for later steps to run after the profile form is saved. */
const onProfileSaved: ((profile: Profile) => void)[] = [];
export const afterProfileSaved = (fn: (profile: Profile) => void) => onProfileSaved.push(fn);

/** Saves name, batch and college (an empty field removes it). */
export async function saveProfile(change: { name: string; batch: number | null; college: CollegeKey | null; collegeOther: string; semester: string | null }) {
  const body = {
    name: change.name.trim().slice(0, 100),
    batch: change.batch,
    college: change.college,
    collegeOther: change.college === 'other' && change.collegeOther.trim() ? change.collegeOther.trim().slice(0, 100) : null,
    semester: change.semester,
  };
  await userRequest('PATCH', '', body); // null deletes a field
  const profile: Profile = { ...state.profile, name: body.name, batch: body.batch ?? undefined, college: body.college ?? undefined, collegeOther: body.collegeOther ?? undefined, semester: body.semester ?? undefined };
  set({ profile });
  onProfileSaved.forEach((fn) => fn(profile));
}

/** At most this many starred subjects. */
export const MAX_FAVORITES = 40;
/** A subject starred while signed out, saved once sign-in finishes. */
let pendingFavorite: string | null = null;

export const isFavorite = (profile: Profile | null, subjectId: string) => Boolean(profile?.favorites?.[subjectId]);

/** Stars or un-stars a subject. Signed out: signs in first, then stars it. */
export async function toggleFavorite(subjectId: string) {
  if (state.status !== 'signed-in' || !state.profile) {
    pendingFavorite = subjectId;
    return openSignIn();
  }
  const favorites = { ...state.profile.favorites };
  const on = !favorites[subjectId];
  if (on && Object.keys(favorites).length >= MAX_FAVORITES) {
    set({ error: `You can star up to ${MAX_FAVORITES} subjects.` });
    return;
  }
  if (on) favorites[subjectId] = Date.now();
  else delete favorites[subjectId];
  const before = state.profile.favorites;
  updateLocalProfile({ favorites }); // shown at once; undone if saving fails
  try {
    await userRequest(on ? 'PUT' : 'DELETE', `/favorites/${encodeURIComponent(subjectId)}`, on ? favorites[subjectId] : undefined);
  } catch (e) {
    updateLocalProfile({ favorites: before });
    set({ error: e instanceof Error ? e.message : String(e) });
  }
}

afterProfileLoaded((profile) => {
  const id = pendingFavorite;
  pendingFavorite = null;
  if (id && !isFavorite(profile, id)) void toggleFavorite(id);
});

// Someone who signed in before: confirm their session as the site starts.
if (typeof window !== 'undefined' && DB_URL && readFlag()) {
  state = { ...state, status: 'checking' };
  void loadAuth();
}

/** Per-file marks kept in the profile: file key → when it was set. */
export type MarkField = 'starredFiles' | 'solved';
/** A mark set while signed out, saved once sign-in finishes. */
let pendingMark: { field: MarkField; key: string; max: number } | null = null;

/** Sets or clears one file mark (signs in first if needed). `max` caps how many can be set. */
export async function toggleMark(field: MarkField, key: string, max: number) {
  if (state.status !== 'signed-in' || !state.profile) {
    pendingMark = { field, key, max };
    return openSignIn();
  }
  const marks = { ...state.profile[field] };
  const on = !marks[key];
  if (on && Object.keys(marks).length >= max) {
    set({ error: `You can mark up to ${max} files.` });
    return;
  }
  if (on) marks[key] = Date.now();
  else delete marks[key];
  const before = state.profile[field];
  updateLocalProfile({ [field]: marks });
  try {
    await userRequest(on ? 'PUT' : 'DELETE', `/${field}/${key}`, on ? marks[key] : undefined);
  } catch (e) {
    updateLocalProfile({ [field]: before });
    set({ error: e instanceof Error ? e.message : String(e) });
  }
}

afterProfileLoaded((profile) => {
  const mark = pendingMark;
  pendingMark = null;
  if (mark && !profile[mark.field]?.[mark.key]) void toggleMark(mark.field, mark.key, mark.max);
});

export const RECENT_FILES = 5;

/** Remembers a file someone opened while signed in, keeping only the newest few. */
export function recordRecent(key: string) {
  if (state.status !== 'signed-in' || !state.profile) return;
  const recent = { ...state.profile.recent };
  const newest = Object.entries(recent).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (newest === key) return; // already on top
  recent[key] = Date.now();
  const change: Record<string, number | null> = { [key]: recent[key] };
  for (const [old] of Object.entries(recent).sort((a, b) => b[1] - a[1]).slice(RECENT_FILES)) {
    delete recent[old];
    change[old] = null; // removed from the account too
  }
  updateLocalProfile({ recent });
  void userRequest('PATCH', '/recent', change).catch(() => {});
}

/** Lists papers just sent through /send-paper on the account, newest last. */
export function recordSentPapers(papers: { file: string; pullRequest?: string }[]) {
  if (state.status !== 'signed-in' || !state.profile || !papers.length) return;
  const now = Date.now();
  const added: Record<string, SentPaper> = {};
  papers.forEach((p, i) => {
    added[`${now.toString(36)}${i}`] = { file: p.file.slice(0, 200), ...(p.pullRequest ? { pr: p.pullRequest.slice(0, 300) } : {}), at: now };
  });
  updateLocalProfile({ sent: { ...state.profile.sent, ...added } });
  void userRequest('PATCH', '/sent', added).catch(() => {});
}

/** Everything saved in the account, plus the sign-in details, as a JSON file to download. */
export async function downloadMyData() {
  if (!current) return;
  const saved = await userRequest('GET');
  const data = {
    exportedAt: new Date().toISOString(),
    site: 'BECE Vault (notes.arpanadhikari7.com.np)',
    signIn: { provider: 'Google', name: current.displayName, email: current.email, photo: current.photoURL, accountCreated: current.metadata.creationTime, lastSignIn: current.metadata.lastSignInTime },
    profile: saved,
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `bece-vault-my-data-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The current account state, outside React. */
export const getAccount = () => state;

export function useAccount(): AccountState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => state,
  );
}

export const accountsEnabled = Boolean(DB_URL);
