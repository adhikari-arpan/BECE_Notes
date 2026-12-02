import { Star } from 'lucide-react';
import { accountsEnabled, toggleMark, useAccount } from '@/content/account';
import { fileMarkKey } from '@/content/fileIndex';
import type { NoteFile } from '@/content/notes';

export const MAX_STARRED_FILES = 100;

/** ☆ beside an open file or paper: stars it for "Your subjects" and the account page (signs in first if needed). */
export function FileStarButton({ file }: { file: NoteFile }) {
  const { status, profile } = useAccount();
  if (!accountsEnabled) return null;
  const key = fileMarkKey(file);
  const on = Boolean(profile?.starredFiles?.[key]);
  const label = on ? 'Remove from your starred files' : status === 'signed-in' ? 'Star this file' : 'Sign in to star this file';
  return (
    <button type="button" className={`icon-button file-star ${on ? 'is-on' : ''}`} onClick={() => void toggleMark('starredFiles', key, MAX_STARRED_FILES)} disabled={status === 'checking'} aria-pressed={on} aria-label={label} title={label}>
      <Star size={15} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}
