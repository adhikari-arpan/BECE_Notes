import { pastQuestionCollections, pastQuestionsPath, semesters, subjectPath, type NoteFile } from '@/content/notes';
import { hash8 } from '@/content/visits';

/**
 * Every note file and past paper by a short key (8 hex characters from its id), so the account can
 * keep starred, solved and recent files as small "key → time" lists that work as database keys.
 */
export interface IndexedFile {
  key: string;
  file: NoteFile;
  kind: 'note' | 'paper';
  /** Page that opens the file. */
  href: string;
  title: string;
  /** Subject and semester, e.g. "Programming in C · Semester I". */
  where: string;
}

export const fileMarkKey = (file: NoteFile) => hash8(file.id);

let index: Map<string, IndexedFile> | null = null;
function build() {
  const map = new Map<string, IndexedFile>();
  for (const semester of semesters) {
    for (const subject of semester.subjects) {
      if (subject.kind === 'syllabus' || subject.electiveSlot) continue;
      for (const file of subject.files) {
        const key = fileMarkKey(file);
        if (!map.has(key)) map.set(key, { key, file, kind: 'note', href: subjectPath(semester, subject, file), title: file.name.replace(/\.[a-z0-9]+$/i, ''), where: `${subject.name} · ${semester.label}` });
      }
    }
  }
  for (const c of pastQuestionCollections) {
    for (const file of c.files) {
      const key = fileMarkKey(file);
      const subject = (file.folder.split('/')[0] || 'Past paper').replace(/_+/g, ' ');
      if (!map.has(key)) map.set(key, { key, file, kind: 'paper', href: pastQuestionsPath(c.semester, file), title: file.name.replace(/\.[a-z0-9]+$/i, '').replace(/_+/g, ' '), where: `${subject} past paper · ${c.semester.label}` });
    }
  }
  return map;
}

/** The files in a "key → time" list that still exist, newest first. */
export function markedFiles(marks: Record<string, number> | undefined): IndexedFile[] {
  if (!marks) return [];
  index ??= build();
  return Object.entries(marks)
    .sort((a, b) => b[1] - a[1])
    .flatMap(([key]) => {
      const found = index!.get(key);
      return found ? [found] : [];
    });
}

/** How many past papers each subject has, keyed like IndexedFile.where ("Applied Physics past paper · Semester I"). */
export function paperTotals(): Map<string, number> {
  index ??= build();
  const totals = new Map<string, number>();
  for (const f of index.values()) if (f.kind === 'paper') totals.set(f.where, (totals.get(f.where) ?? 0) + 1);
  return totals;
}
