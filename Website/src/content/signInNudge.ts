import { useSyncExternalStore } from 'react';
import { deviceStore } from '@/content/consent';
import { getAccount } from '@/content/account';

/**
 * A small "Sign in to save your progress" note (SignInNudge.tsx), shown to someone signed out after
 * they've opened a few files. Closing it hides it for two weeks. Counted in this browser only.
 */
const COUNT_KEY = 'bece-notes:files-opened';
const DISMISSED_KEY = 'bece-notes:signin-nudge-dismissed';
const SHOW_AFTER = 3;
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

let visible = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

const dismissedRecently = () => Date.now() - (Number(deviceStore.get(DISMISSED_KEY)) || 0) < SNOOZE_MS;

/** Call when a note or past paper is opened. */
export function noteFileOpened() {
  if (getAccount().status !== 'signed-out' || visible) return;
  const count = (Number(deviceStore.get(COUNT_KEY)) || 0) + 1;
  deviceStore.set(COUNT_KEY, String(count));
  if (count >= SHOW_AFTER && !dismissedRecently()) {
    visible = true;
    notify();
  }
}

/** Hides the note (for two weeks when `snooze`, e.g. the ✕; just now when they press Sign in). */
export function hideSignInNudge(snooze: boolean) {
  if (snooze) deviceStore.set(DISMISSED_KEY, String(Date.now()));
  visible = false;
  notify();
}

export function useSignInNudge(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => visible,
    () => false,
  );
}
