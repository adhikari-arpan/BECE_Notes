import { afterProfileLoaded, afterProfileSaved, updateLocalProfile, userRequest, type Profile } from '@/content/account';
import { hitCounter } from '@/content/visits';

/**
 * Signed-in member counts for /analytics. Like the visit counters these are anonymous "+1"s: no
 * name or account id is stored with them.
 *
 * - counters/bece-notes-mem/created                 accounts created
 * - counters/bece-notes-mem-2026-12-01/active       members active that day (once each per day)
 * - counters/bece-notes-mem-2026-12/active          members active that month (once each per month)
 * - counters/bece-notes-mem-2026-12-b-2022/active   ...by batch, that month
 * - counters/bece-notes-mem-2026-12-c-ncit/active   ...by college, that month
 * - counters/bece-notes-mem-2026-12-s-5/active      ...by current semester, that month
 *
 * "Once each" is kept by marks in the person's own profile (lastActiveDay, lastActiveMonth,
 * countedMonth), so it holds across devices.
 */

export const MEMBERS_SINCE = '1 December 2026';
const PREFIX = 'bece-notes-mem';
export const memberSite = {
  all: PREFIX,
  day: (day: string) => `${PREFIX}-${day}`,
  month: (month: string) => `${PREFIX}-${month}`,
  batch: (month: string, batch: number) => `${PREFIX}-${month}-b-${batch}`,
  college: (month: string, college: string) => `${PREFIX}-${month}-c-${college}`,
  semester: (month: string, semester: string) => `${PREFIX}-${month}-s-${semester}`,
};

/** Today in Nepal as YYYY-MM-DD. */
const nepalDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

/** Counts batch and college once a month, as soon as the profile has either. */
function countProfile(profile: Profile, month: string, change: Partial<Profile>) {
  if (profile.countedMonth === month || (!profile.batch && !profile.college)) return;
  if (profile.batch) hitCounter(memberSite.batch(month, profile.batch), 'active');
  if (profile.college) hitCounter(memberSite.college(month, profile.college), 'active');
  change.countedMonth = month;
}

/** Counts the current semester once a month (on its own: it's often added later than batch and college). */
function countSemester(profile: Profile, month: string, change: Partial<Profile>) {
  if (!profile.semester || profile.semesterCountedMonth === month) return;
  hitCounter(memberSite.semester(month, profile.semester), 'active');
  change.semesterCountedMonth = month;
}

function save(change: Partial<Profile>) {
  if (!Object.keys(change).length) return;
  updateLocalProfile(change);
  void userRequest('PATCH', '', change).catch(() => {});
}

afterProfileLoaded((profile, isNew) => {
  if (isNew) hitCounter(memberSite.all, 'created');
  const day = nepalDay();
  const month = day.slice(0, 7);
  const change: Partial<Profile> = {};
  if (profile.lastActiveDay !== day) {
    hitCounter(memberSite.day(day), 'active');
    change.lastActiveDay = day;
  }
  if (profile.lastActiveMonth !== month) {
    hitCounter(memberSite.month(month), 'active');
    change.lastActiveMonth = month;
  }
  countProfile(profile, month, change);
  countSemester(profile, month, change);
  save(change);
});

afterProfileSaved((profile) => {
  const change: Partial<Profile> = {};
  const month = nepalDay().slice(0, 7);
  countProfile(profile, month, change);
  countSemester(profile, month, change);
  save(change);
});
