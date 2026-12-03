import { useSyncExternalStore } from 'react';
import { afterProfileLoaded, getAccount, updateLocalProfile, userRequest } from '@/content/account';
import { deviceStore } from '@/content/consent';

/**
 * The CGPA calculator saves to this browser (deviceStore); when someone is signed in it also saves to
 * their account (users/<uid>/cgpa), so their grades follow them to other devices. On sign-in the
 * account's copy wins; an account with nothing saved yet takes this browser's grades.
 */

/** Account field → the browser key the calculator uses. */
const KEYS = {
  legacy: 'bece-cgpa-v1',
  y2025: 'bece-cgpa-2025-v1',
  custom: 'bece-cgpa-custom-v1',
  mode: 'bece-notes:cgpa-mode',
  batch: 'bece-notes:cgpa-batch',
} as const;
type Field = keyof typeof KEYS;
const FIELD_OF = new Map<string, Field>(Object.entries(KEYS).map(([field, key]) => [key, field as Field]));

let version = 0;
const listeners = new Set<() => void>();

const timers = new Map<Field, number>();
/** Saves one value to the account a moment after the last change (typing a grade doesn't send every key). */
function upload(field: Field, value: string) {
  if (getAccount().status !== 'signed-in') return;
  window.clearTimeout(timers.get(field));
  timers.set(field, window.setTimeout(() => {
    updateLocalProfile({ cgpa: { ...getAccount().profile?.cgpa, [field]: value } });
    void userRequest('PUT', `/cgpa/${field}`, value).catch(() => {});
  }, 1200));
}

/** Drop-in for deviceStore in the calculator: also saves to the account when signed in. */
export const cgpaStore = {
  get: (key: string) => deviceStore.get(key),
  set: (key: string, value: string) => {
    deviceStore.set(key, value);
    const field = FIELD_OF.get(key);
    if (field && value.length <= 50000) upload(field, value);
  },
};

afterProfileLoaded((profile) => {
  const saved = profile.cgpa ?? {};
  if (Object.keys(saved).length) {
    for (const [field, key] of Object.entries(KEYS)) {
      const value = saved[field];
      if (typeof value === 'string') deviceStore.set(key, value);
    }
    version += 1; // the calculator reloads with the account's grades
    listeners.forEach((l) => l());
    return;
  }
  const local: Record<string, string> = {};
  for (const [field, key] of Object.entries(KEYS)) {
    const value = deviceStore.get(key);
    if (value && value !== '{}' && value.length <= 50000) local[field] = value;
  }
  if (Object.keys(local).length) {
    updateLocalProfile({ cgpa: local });
    void userRequest('PATCH', '/cgpa', local).catch(() => {});
  }
});

/** Changes when the account's grades replace the browser's, so the calculator can start over with them. */
export function useCgpaVersion() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => version,
    () => version,
  );
}
