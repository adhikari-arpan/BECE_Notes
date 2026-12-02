import { CheckCircle2, Circle } from 'lucide-react';
import { accountsEnabled, toggleMark, useAccount } from '@/content/account';
import { fileMarkKey, markedFiles } from '@/content/fileIndex';
import type { NoteFile } from '@/content/notes';

const MAX_SOLVED = 1000;

/** The signed-in person's solved papers: `on` is false when signed out (lists then show paper counts). */
export function useSolved() {
  const { status, profile } = useAccount();
  const marks = profile?.solved;
  return { on: status === 'signed-in', has: (f: NoteFile) => Boolean(marks?.[fileMarkKey(f)]) };
}

/** ✓ shown on a solved paper in the list. */
export const SolvedTick = () => <CheckCircle2 size={16} className="solved-tick" aria-label="Solved" />;

/** "Mark solved" on an open past paper (signs in first if needed). */
export function SolvedButton({ file }: { file: NoteFile }) {
  const { status, profile } = useAccount();
  if (!accountsEnabled) return null;
  const key = fileMarkKey(file);
  const on = Boolean(profile?.solved?.[key]);
  const label = on ? 'Solved: press to undo' : status === 'signed-in' ? 'Mark this paper as solved' : 'Sign in to track solved papers';
  return (
    <button type="button" className={`solved-button ${on ? 'is-on' : ''}`} onClick={() => void toggleMark('solved', key, MAX_SOLVED)} disabled={status === 'checking'} aria-pressed={on} title={label} aria-label={label}>
      {on ? <CheckCircle2 size={15} /> : <Circle size={15} />}
      <span>{on ? 'Solved' : 'Mark solved'}</span>
    </button>
  );
}

/** /account: how many past papers are solved, per subject. */
export function SolvedSummary({ solved }: { solved: Record<string, number> | undefined }) {
  const files = markedFiles(solved).filter((f) => f.kind === 'paper');
  const bySubject = new Map<string, number>();
  for (const f of files) bySubject.set(f.where, (bySubject.get(f.where) ?? 0) + 1);
  return (
    <div className="account-card">
      <h3><CheckCircle2 size={17} /> Solved past papers</h3>
      {files.length ? (
        <>
          <p>You’ve solved <strong>{files.length}</strong> {files.length === 1 ? 'paper' : 'papers'}.</p>
          <ul className="account-solved">
            {[...bySubject].sort((a, b) => b[1] - a[1]).map(([where, n]) => <li key={where}><span>{where.replace(' past paper', '')}</span><b>{n}</b></li>)}
          </ul>
        </>
      ) : (
        <p>None yet. Open a past paper and press <b>Mark solved</b> to track your practice.</p>
      )}
    </div>
  );
}
