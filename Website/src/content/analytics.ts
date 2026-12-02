import { pastQuestionCollections, pastQuestionFolders, pastQuestionsPath, pastSubjectPath, semesterPath, semesters, subjectPath, type Semester, type Subject } from '@/content/notes';
import { syllabusPath, syllabusSemesters } from '@/content/curriculum2025';
import { ASSESSMENTS_FOLDER, PAST_PAPER_SHORT } from '@/content/curriculumData';
import { PU_GUIDE_PATH } from '@/content/puGuide';
import { BATCHES, COLLEGES } from '@/content/account';
import { memberSite } from '@/content/members';
import { COUNTRY_CODES, breakdownSite, hash8, helpCounter, pageDayKey, type Breakdown } from '@/content/visits';

/**
 * Reading side of the visit counters, for the unlisted /analytics page. Every number is one
 * counter in the Firebase database (see visits.ts); the database only lets the browser read a
 * counter by its exact name, so the page asks for each one it knows about.
 */

const DB_URL = (import.meta.env.VITE_FIREBASE_DB_URL ?? '').replace(/\/+$/, '');
const SITE = 'bece-notes';
/** A counter's raw value straight from the database, which anyone can open to check the page. */
export const rawCounterUrl = (site: string, counter: string) => `${DB_URL}/counters/${site}/${counter}.json`;
/** The database's address, e.g. "web-counters-default-rtdb.asia-southeast1.firebasedatabase.app". */
export const DB_HOST = DB_URL.replace(/^https?:\/\//, '');

/** The first day with daily counters is found from the data; reading starts here. */
const DAILY_FROM = '2026-09-25';

/** Parts of the site, as counted per page visit (App.tsx passes `sectionFor(page)`). */
export const SECTIONS = [
  { key: 'home', label: 'Home page' },
  { key: 'notes', label: 'Notes overview' },
  { key: 'semester', label: 'Semester pages' },
  { key: 'subject', label: 'Subject notes (reading)' },
  { key: 'past-questions', label: 'Past questions' },
  { key: 'syllabus', label: 'Syllabus' },
  { key: 'cgpa', label: 'CGPA calculator' },
  { key: 'grading', label: 'PU grading guide' },
  { key: 'other', label: 'About, contributors and other pages' },
] as const;

const SECTION_OF_PAGE: Record<string, (typeof SECTIONS)[number]['key']> = {
  home: 'home',
  notes: 'notes',
  semester: 'semester',
  subject: 'subject',
  'past-questions': 'past-questions',
  'past-questions-semester': 'past-questions',
  syllabus: 'syllabus',
  'syllabus-semester': 'syllabus',
  'cgpa-calculator': 'cgpa',
  'pu-grading-system': 'grading',
};
export const sectionFor = (page: string) => SECTION_OF_PAGE[page] ?? 'other';
/**
 * A subject's counter key: its semester and a short fixed code from its URL name, e.g. "3-1f0a9c2e".
 * Counter names may be at most 40 characters, which full subject names would pass.
 */
export const subjectKey = (semester: Semester, subject: Subject) => `${semester.id}-${hash8(subject.slug)}`;

export const DEVICES = [
  { key: 'mobile', label: 'Phone' },
  { key: 'desktop', label: 'Computer' },
  { key: 'tablet', label: 'Tablet' },
] as const;

export const SOURCES = [
  { key: 'direct', label: 'Direct (typed, bookmark or app)' },
  { key: 'google', label: 'Google' },
  { key: 'facebook', label: 'Facebook / Messenger' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'telegram', label: 'Telegram' },
  { key: 'share', label: 'Shared from a phone' },
  { key: 'qr', label: 'Scanned the QR code' },
  { key: 'discord', label: 'Discord' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'x', label: 'X (Twitter)' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'reddit', label: 'Reddit' },
  { key: 'ai-assistant', label: 'AI assistants (ChatGPT, Claude…)' },
  { key: 'bing', label: 'Bing' },
  { key: 'other-search', label: 'Other search engines' },
  { key: 'github', label: 'GitHub' },
  { key: 'portfolio', label: 'Arpan’s portfolio' },
  { key: 'other', label: 'Other websites' },
] as const;

/** "NP" → 🇳🇵 (two regional-indicator letters). */
/** A small flag image: Windows has no flag emoji (it shows "NP"), so images work everywhere. */
const flagUrl = (code: string) => `https://flagcdn.com/${code.toLowerCase()}.svg`;
const regionNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;

/** The countries with their own counter (see visits.ts), plus everything else. */
export const COUNTRIES = [
  ...COUNTRY_CODES.map((code) => ({ key: code.toLowerCase(), label: regionNames?.of(code) ?? code, icon: flagUrl(code) })),
  { key: 'other', label: '🌐  Other countries' },
];

export interface DayCount { date: string; visitors: number; pageViews: number }
export interface Row { key: string; label: string; value: number; /** Image shown before the label, e.g. a country flag. */ icon?: string }
export interface AnalyticsData {
  visitors: number;
  pageViews: number;
  /** One entry per day from the first day with daily counters to today (Nepal time). */
  daily: DayCount[];
  sections: Row[];
  subjects: (Row & { semester: string })[];
  devices: Row[];
  sources: Row[];
  /** Visitors by country (label has the flag), largest first. */
  countries: Row[];
  loadedAt: Date;
}

/** Today in Nepal as YYYY-MM-DD. */
export const nepalToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  const d = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (d <= end) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** One counter's value: null if it was never counted (or the database is unreachable). */
async function read(site: string, counter: string): Promise<number | null> {
  const res = await fetch(`${DB_URL}/counters/${site}/${counter}.json`);
  if (!res.ok) throw new Error(`Counter ${site}/${counter}: HTTP ${res.status}`);
  const value: unknown = await res.json();
  return typeof value === 'number' ? value : null;
}

/** Runs the reads a few at a time, so a long history doesn't open hundreds of requests at once. */
async function pool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** A breakdown counter that can't be read counts as 0, so one bad counter doesn't hide the whole page. */
const readOr0 = (site: string, counter: string) => read(site, counter).then((v) => v ?? 0, () => 0);

const rows = async (kind: Breakdown, list: readonly { key: string; label: string; icon?: string }[], counter: string): Promise<Row[]> =>
  (await pool([...list], 12, async (r) => ({ key: r.key, label: r.label, icon: r.icon, value: await readOr0(breakdownSite(kind, r.key), counter) })))
    .sort((a, b) => b.value - a.value);

/** Everything the analytics page shows. Always reads the live counters (also in local development). */
export async function loadAnalytics(): Promise<AnalyticsData> {
  if (!DB_URL) throw new Error('VITE_FIREBASE_DB_URL is not set, so there are no counters to read.');
  const days = daysBetween(DAILY_FROM, nepalToday());
  const subjectList = semesters.flatMap((sem) =>
    sem.subjects.filter((s) => s.kind !== 'syllabus' && !s.electiveSlot).map((s) => ({ key: subjectKey(sem, s), label: withShort(s.name), semester: sem.label })),
  );

  const [visitors, pageViews, dailyRaw, sections, devices, sources, countries, subjects] = await Promise.all([
    read(SITE, 'visitors'),
    read(SITE, 'pageviews'),
    pool(days, 16, async (date) => ({ date, visitors: await read(`${SITE}-${date}`, 'visitors'), pageViews: await read(`${SITE}-${date}`, 'pageviews') })),
    rows('section', SECTIONS, 'pageviews'),
    rows('device', DEVICES, 'visitors'),
    rows('source', SOURCES, 'visitors'),
    rows('country', COUNTRIES, 'visitors'),
    pool(subjectList, 16, async (s) => ({ ...s, value: await readOr0(breakdownSite('subject', s.key), 'pageviews') })),
  ]);

  // Daily counters began after the lifetime ones: start the series at the first day with data.
  const first = dailyRaw.findIndex((d) => d.visitors !== null || d.pageViews !== null);
  const daily = (first < 0 ? [] : dailyRaw.slice(first)).map((d) => ({ date: d.date, visitors: d.visitors ?? 0, pageViews: d.pageViews ?? 0 }));

  return {
    visitors: visitors ?? 0,
    pageViews: pageViews ?? 0,
    daily,
    sections,
    devices,
    sources,
    countries,
    subjects: subjects.filter((s) => s.value > 0).sort((a, b) => b.value - a.value),
    loadedAt: new Date(),
  };
}

export interface HelpRow { path: string; name: string; where: string; up: number; down: number }

/**
 * "Was this helpful?" votes for every note and past paper. Loaded separately from the rest of the
 * page: it's two counters per file, so it takes a few seconds.
 */
export async function loadHelpfulness(): Promise<HelpRow[]> {
  if (!DB_URL) return [];
  const files = [
    ...semesters.flatMap((sem) => sem.subjects.flatMap((sub) => sub.files.map((f) => ({ path: f.id, name: f.name, where: withShort(sub.name) })))),
    ...pastQuestionCollections.flatMap((c) => c.files.map((f) => ({ path: f.id, name: f.name, where: f.folder?.startsWith(ASSESSMENTS_FOLDER) ? 'College assessment' : `Past paper · ${withShort(f.folder?.split('/')[0] ?? '')}` }))),
  ];
  const rows = await pool(files, 24, async (f) => {
    const site = helpCounter(f.path);
    const [up, down] = await Promise.all([read(site, 'up').catch(() => null), read(site, 'down').catch(() => null)]);
    return { ...f, up: up ?? 0, down: down ?? 0 };
  });
  return rows.filter((r) => r.up + r.down > 0).sort((a, b) => b.up - a.up || a.down - b.down);
}


/**
 * A subject's name with its short form in front, e.g. "C · Programming in C". No semester: a subject can sit in
 * a different semester in each curriculum. Subjects without a short form keep just their name.
 */
export const withShort = (name: string) => {
  const short = PAST_PAPER_SHORT[name.replace(/&/g, 'and')];
  return short ? `${short} · ${name}` : name;
};

/** Every page of the site that can be visited, with a readable name (for "Most visited pages today"). */
function sitePages(): { path: string; label: string }[] {
  const list: { path: string; label: string }[] = [
    { path: '/', label: 'Home' },
    { path: '/notes', label: 'Notes overview' },
    { path: '/past-questions', label: 'Past questions' },
    { path: '/syllabus', label: 'Syllabus' },
    { path: '/cgpa-calculator', label: 'CGPA calculator' },
    { path: PU_GUIDE_PATH, label: 'PU grading system' },
    { path: '/pokhara-university', label: 'Pokhara University' },
    { path: '/be-computer-engineering', label: 'BE Computer Engineering' },
    { path: '/send-paper', label: 'Send a past paper' },
    { path: '/about', label: 'About' },
    { path: '/contributors', label: 'Contributors' },
    { path: '/contributing', label: 'Contribute' },
    { path: '/feedback', label: 'Feedback' },
    { path: '/privacy', label: 'Privacy policy' },
  ];
  for (const s of syllabusSemesters('2025')) list.push({ path: syllabusPath(s.id), label: `Syllabus · ${s.label}` });
  for (const sem of semesters) {
    list.push({ path: semesterPath(sem), label: `${sem.label} notes` });
    for (const sub of sem.subjects) {
      if (sub.kind === 'syllabus' || sub.electiveSlot) continue;
      list.push({ path: subjectPath(sem, sub), label: withShort(sub.name) });
    }
  }
  for (const c of pastQuestionCollections) {
    list.push({ path: pastQuestionsPath(c.semester), label: `Past questions · ${c.semester.label}` });
    for (const f of pastQuestionFolders(c.semester)) {
      if (f.papers > 0) list.push({ path: pastSubjectPath(c.semester, f.name), label: `${withShort(f.name)} past questions` });
    }
  }
  return list;
}

/**
 * Today's page visits for every page, most visited first (pages without a visit are left out).
 * Loaded on its own after the rest of the page: it's one counter per page.
 */
export async function loadTopPagesToday(): Promise<Row[]> {
  if (!DB_URL) return [];
  const day = nepalToday();
  const rows = await pool(sitePages(), 16, async (p) => ({ key: p.path, label: p.label, value: await readOr0(breakdownSite('page', pageDayKey(p.path, day)), 'pageviews') }));
  return rows.filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
}

export interface MembersData {
  created: number;
  today: number;
  thisMonth: number;
  /** Active members per day, last 14 days, oldest first. */
  daily: { date: string; value: number }[];
  /** This month's active members by batch and by college, largest first (empty ones left out). */
  batches: Row[];
  colleges: Row[];
  semesters: Row[];
}

/** Signed-in member counts (see members.ts). Loaded on its own, after the rest of the page. */
export async function loadMembers(): Promise<MembersData | null> {
  if (!DB_URL) return null;
  const day = nepalToday();
  const month = day.slice(0, 7);
  const start = new Date(`${day}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 13);
  const days = daysBetween(start.toISOString().slice(0, 10), day);
  const semesterRows = [...semesters.filter((s) => /^\d+$/.test(s.id)).map((s) => ({ key: s.id, label: s.label })), { key: 'done', label: 'Graduated' }];
  const [created, thisMonth, daily, batches, colleges, semesterCounts] = await Promise.all([
    readOr0(memberSite.all, 'created'),
    readOr0(memberSite.month(month), 'active'),
    pool(days, 14, async (date) => ({ date, value: await readOr0(memberSite.day(date), 'active') })),
    pool(BATCHES, 12, async (y) => ({ key: String(y), label: `Batch ${y}`, value: await readOr0(memberSite.batch(month, y), 'active') })),
    pool([...COLLEGES], 12, async (c) => ({ key: c.key, label: c.name, value: await readOr0(memberSite.college(month, c.key), 'active') })),
    pool(semesterRows, 9, async (s) => ({ ...s, value: await readOr0(memberSite.semester(month, s.key), 'active') })),
  ]);
  const nonZero = (rows: Row[]) => rows.filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  return { created, today: daily[daily.length - 1]?.value ?? 0, thisMonth, daily, batches: nonZero(batches), colleges: nonZero(colleges), semesters: nonZero(semesterCounts) };
}
