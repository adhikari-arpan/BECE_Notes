import { semesters, type Semester, type Subject } from '@/content/notes';
import type { Profile } from '@/content/account';

/** Every subject with the semester whose page it lives on (elective slots point elsewhere, so they're skipped). */
const BY_ID = new Map<string, { semester: Semester; subject: Subject }>();
for (const semester of semesters) {
  for (const subject of semester.subjects) {
    if (!subject.electiveSlot && !BY_ID.has(subject.id)) BY_ID.set(subject.id, { semester, subject });
  }
}

/** The starred subjects that still exist, most recently starred first. */
export function favoriteSubjects(profile: Profile | null) {
  return Object.entries(profile?.favorites ?? {})
    .sort((a, b) => b[1] - a[1])
    .flatMap(([id]) => {
      const found = BY_ID.get(id);
      return found ? [found] : [];
    });
}
