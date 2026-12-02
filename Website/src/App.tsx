import { lazy, Suspense, useEffect } from 'react';
import { findPastSubject, findSemester, findSubject, fileKey, pastKey, pastQuestionCollections } from '@/content/notes';
import { HomeView } from '@/components/HomeView';
import { SemesterView } from '@/components/SemesterView';
import { Loader } from '@/components/Loader';
import { semesters2025 } from '@/content/curriculum2025';
import { PU_GUIDE_DESCRIPTION, PU_GUIDE_TITLE } from '@/content/puGuide';
import { SITE_SEO_TITLE, subjectNotesDescription, subjectNotesTitle, subjectPapersDescription, subjectPapersTitle } from '@/content/seo';
import { Footer } from '@/components/Footer';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ChiyaButton, TipJar } from '@/components/TipJar';
import { Logo } from '@/components/Logo';
import { Link } from '@/components/Link';
import { SiteSearch } from '@/components/SiteSearch';
import { MobileMenu } from '@/components/MobileMenu';
import { AccountButton } from '@/components/AccountButton';
import '@/content/members';
import '@/content/cgpaSync';
import { useLocation } from '@/content/router';
import { trackPageView } from '@/content/visits';
import { sectionFor, subjectKey } from '@/content/analytics';
import { SITE_URL } from '@/content/watermark';

// Pages other than home/semester/subject load their code only when opened, keeping the first download small.
const SubjectView = lazy(() => import('@/components/SubjectView').then((m) => ({ default: m.SubjectView })));
const PastQuestionsPage = lazy(() => import('@/components/SubjectView').then((m) => ({ default: m.PastQuestionsPage })));
const AboutView = lazy(() => import('@/components/AboutView').then((m) => ({ default: m.AboutView })));
const ContributorsView = lazy(() => import('@/components/ContributorsView').then((m) => ({ default: m.ContributorsView })));
const ContributingView = lazy(() => import('@/components/ContributingView').then((m) => ({ default: m.ContributingView })));
const NotFoundView = lazy(() => import('@/components/NotFoundView').then((m) => ({ default: m.NotFoundView })));
const PrivacyView = lazy(() => import('@/components/PrivacyView').then((m) => ({ default: m.PrivacyView })));
const CgpaView = lazy(() => import('@/components/CgpaView').then((m) => ({ default: m.CgpaView })));
const GradingGuideView = lazy(() => import('@/components/GradingGuideView').then((m) => ({ default: m.GradingGuideView })));
const PastQuestionsIndexView = lazy(() => import('@/components/PastQuestionsIndexView').then((m) => ({ default: m.PastQuestionsIndexView })));
const NotesIndexView = lazy(() => import('@/components/NotesIndexView').then((m) => ({ default: m.NotesIndexView })));
const BeceView = lazy(() => import('@/components/BeceView').then((m) => ({ default: m.BeceView })));
const PokharaUniversityView = lazy(() => import('@/components/PokharaUniversityView').then((m) => ({ default: m.PokharaUniversityView })));
const FeedbackView = lazy(() => import('@/components/FeedbackView').then((m) => ({ default: m.FeedbackView })));
const SendPaperView = lazy(() => import('@/components/SendPaperView').then((m) => ({ default: m.SendPaperView })));
const SponsorView = lazy(() => import('@/components/SponsorView').then((m) => ({ default: m.SponsorView })));
const AnalyticsView = lazy(() => import('@/components/AnalyticsView').then((m) => ({ default: m.AnalyticsView })));
const AccountView = lazy(() => import('@/components/AccountView').then((m) => ({ default: m.AccountView })));
const SyllabusView = lazy(() => import('@/components/SyllabusView').then((m) => ({ default: m.SyllabusView })));

/** "Semester 1 (I)" / "Semester 1": people search with digits, the curriculum uses Roman numerals. */
const semNumber = (s: { id: string }) => (/^\d+$/.test(s.id) ? s.id : null);
const semFull = (s: { id: string; label: string }) => (semNumber(s) ? `Semester ${s.id} (${s.label.replace('Semester ', '')})` : s.label);
const semShort = (s: { id: string; label: string }) => (semNumber(s) ? `Semester ${s.id}` : s.label);

const SITE_TITLE = SITE_SEO_TITLE;
/** The site-wide description from index.html, restored on pages without their own. */
let defaultDescription = '';

/**
 * Routes:
 *   /                                 home
 *   /send-paper                       send a past paper without GitHub (opens a pull request for review)
 *   /about, /contributors, /contributing, /privacy, /feedback, /notes, /past-questions, /pokhara-university, /be-computer-engineering, /cgpa-calculator, /pu-grading-system
 *   /syllabus, /syllabus/semester-1   the syllabus: all semesters, or one semester's courses (follows the structure switch)
 *   /past-questions/semester-1        a semester's past papers; ?file=<path in its folder> opens one
 *   /past-questions/semester-1/calculus-i  one subject's past papers
 *   /analytics                         live visit numbers; unlisted (linked nowhere, noindex)
 *   /sponsor                           sponsor spots and tiers; unlisted like /analytics (they link to each other)
 *   /account                           optional sign-in (beta) and the person's profile; noindex
 *   /semester-1, /electives, ...      a semester (or collection)
 *   /semester-1/programming-in-c      a subject; ?file=<path in subject> opens a specific file
 */
function App() {
  const { pathname, params } = useLocation();
  const [first, second, third] = pathname.split('/').filter(Boolean);

  const staticPage = !second && (first === 'about' || first === 'contributors' || first === 'contributing' || first === 'send-paper' || first === 'privacy' || first === 'feedback' || first === 'notes' || first === 'past-questions' || first === 'pokhara-university' || first === 'be-computer-engineering' || first === 'cgpa-calculator' || first === 'pu-grading-system' || first === 'syllabus' || first === 'analytics' || first === 'sponsor' || first === 'account') ? first : null;
  // /syllabus/semester-N
  const syllabusSemester = first === 'syllabus' && second ? semesters2025.find((s) => `semester-${s.id}` === second) : undefined;
  // /past-questions/semester-N
  const pastQuestions = first === 'past-questions' && second ? pastQuestionCollections.find((c) => c.semester.slug === second) : undefined;
  // /past-questions/semester-N/<subject>
  const pastSubject = pastQuestions && third ? findPastSubject(pastQuestions.semester, third) : undefined;
  const semester = !staticPage && first && first !== 'syllabus' && first !== 'past-questions' ? findSemester(first) : undefined;
  const subject = semester && second ? findSubject(semester, second) : undefined;

  const page = pathname === '/' ? 'home'
    : staticPage ?? (syllabusSemester ? 'syllabus-semester' : pastQuestions && (!third || pastSubject) ? 'past-questions-semester' : subject ? 'subject' : semester && !second ? 'semester' : 'not-found');

  const requestedFile = params.get('file');
  const initialFile = subject && requestedFile ? subject.files.find((f) => fileKey(subject, f) === requestedFile) : undefined;
  const initialPaper = pastQuestions && requestedFile ? pastQuestions.files.find((f) => pastKey(f) === requestedFile) : undefined;

  // Opening another page starts at the top, not mid-scroll (switching files within a subject doesn't).
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  // Every page opened (home, a semester, a subject, about...) counts as one page visit, also by part of
  // the site and subject for /analytics. Looking at /analytics or /sponsor isn't counted.
  useEffect(() => {
    if (page === 'analytics' || page === 'sponsor') return;
    trackPageView(pathname, sectionFor(page), page === 'subject' && semester && subject ? subjectKey(semester, subject) : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per address; page/semester/subject follow from it
  }, [pathname]);

  // A description per page — the grey text under the title in search results.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) return;
    if (!defaultDescription) defaultDescription = meta.content;
    const clip = (text: string) => (text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text);
    meta.content = subject && semester
      ? clip(subjectNotesDescription(subject.name, subject.code, semShort(semester), subject.units, subject.description))
      : pastQuestions && pastSubject
        ? clip(subjectPapersDescription(pastSubject.name, semShort(pastQuestions.semester), pastSubject.papers))
      : semester
        ? clip(`${semFull(semester)} notes for Pokhara University BE Computer Engineering: ${semester.subjects.filter((s) => s.kind === 'course').map((s) => s.name).join(', ')}.`)
        : staticPage === 'cgpa-calculator'
          ? 'Free CGPA and SGPA calculator for Pokhara University BE Computer Engineering (BECE), with every semester’s subjects, credit hours and the official PU grading scale.'
          : staticPage === 'pu-grading-system'
            ? clip(PU_GUIDE_DESCRIPTION)
            : staticPage === 'notes'
              ? 'Free semester-wise notes for Pokhara University BE Computer Engineering (BECE): lecture notes, handwritten notes, lab works and syllabus for every semester, sorted by subject.'
            : staticPage === 'pokhara-university'
              ? 'About Pokhara University (PU), Nepal: established 1997, its faculties, schools and affiliated colleges, with links to the BECE syllabus and PU grading guide.'
            : staticPage === 'be-computer-engineering'
              ? 'About BE Computer Engineering (BECE) at Pokhara University: a four-year, eight-semester degree, what it covers year by year, with notes, past questions and syllabus.'
            : staticPage === 'past-questions'
              ? 'Pokhara University BE Computer Engineering past exam papers and college assessments for all 8 semesters, sorted by subject and year.'
            : staticPage === 'send-paper'
              ? 'Send a Pokhara University BE Computer Engineering past exam paper to BECE Vault, no GitHub needed: pick the subject, year and term, add the PDF or photos.'
            : staticPage === 'feedback'
              ? 'Send feedback about BECE Vault: report mistakes or missing notes, or suggest improvements. No email needed; you can stay anonymous.'
            : staticPage === 'syllabus'
              ? 'Pokhara University BE Computer Engineering syllabus: all 8 semesters with course codes, credit hours, lecture/tutorial/practical hours and course summaries.'
              : pastQuestions
                ? clip(`${semFull(pastQuestions.semester)} past exam papers and college assessments, Pokhara University BE Computer Engineering, sorted by subject and year.`)
              : syllabusSemester
                ? clip(`${syllabusSemester.label} syllabus, Pokhara University BE Computer Engineering: ${syllabusSemester.courses.map((c) => c.name).join(', ')}.`)
                : defaultDescription;
  }, [semester, subject, staticPage, syllabusSemester, pastQuestions, pastSubject]);

  // Each page's official address, so search engines index every semester/subject page on its own
  // (without ?file=…, so a subject is one page, not one per file). Missing pages are kept out of results.
  useEffect(() => {
    const url = `${SITE_URL}${pathname === '/' ? '/' : pathname}`;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', url);
    document.querySelector('meta[name="robots"]')?.setAttribute('content', page === 'not-found' ? 'noindex, follow' : page === 'analytics' || page === 'sponsor' || page === 'account' ? 'noindex, nofollow' : 'index, follow');
  }, [pathname, page]);

  // A title per page, for browser tabs, bookmarks and search results.
  useEffect(() => {
    const titles: Record<string, string> = { about: 'About', contributors: 'Contributors', contributing: 'Contribute', 'send-paper': 'Send a Past Paper', privacy: 'Privacy Policy', feedback: 'Website Feedback', 'past-questions': 'Past Questions — Pokhara University BE Computer Engineering', 'pokhara-university': 'Pokhara University (PU) — About', 'be-computer-engineering': 'BE Computer Engineering (BECE) at Pokhara University — About', notes: 'Semester-Wise Notes — Pokhara University BE Computer Engineering', 'cgpa-calculator': 'CGPA Calculator — Pokhara University BECE', 'pu-grading-system': PU_GUIDE_TITLE, syllabus: 'BE Computer Engineering Syllabus — Pokhara University', analytics: 'Site Analytics', sponsor: 'Sponsor BECE Vault', account: 'Your Account' };
    document.title = page === 'home' ? SITE_TITLE
      : staticPage ? `${titles[staticPage]} | BECE Vault`
      : syllabusSemester ? `${syllabusSemester.label} Syllabus — PU BE Computer Engineering | BECE Vault`
      : pastQuestions && pastSubject ? subjectPapersTitle(pastSubject.name, semShort(pastQuestions.semester))
      : pastQuestions ? `${semFull(pastQuestions.semester)} Past Questions — Pokhara University BECE | BECE Vault`
      : subject && semester ? subjectNotesTitle(subject.name, semShort(semester))
      : semester ? `${semFull(semester)} Notes — Pokhara University BE Computer Engineering | BECE Vault`
      : 'Page not found | BECE Vault';
  }, [page, staticPage, semester, subject, syllabusSemester, pastQuestions, pastSubject]);

  return (
    <div className={`app-shell ${page === 'subject' ? 'app-shell-fixed' : ''}`}>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand-lockup">
            <div className="brand-mark"><Logo /></div>
            <div>
              <span className="brand-name">BECE Vault</span>
            </div>
          </Link>
          <SiteSearch />
          <nav className="top-actions">
            {page !== 'home' && <Link to="/" className="text-button">Home</Link>}
            {page !== 'notes' && <Link to="/notes" className="text-button">Notes</Link>}
            {!page.startsWith('past-questions') && <Link to="/past-questions" className="text-button">Past Questions</Link>}
            {!page.startsWith('syllabus') && <Link to="/syllabus" className="text-button">Syllabus</Link>}
            {page !== 'cgpa-calculator' && <Link to="/cgpa-calculator" className="text-button">CGPA Calculator</Link>}
            <AccountButton />
            <ChiyaButton />
            <ThemeToggle />
          </nav>
          <MobileMenu page={page} />
        </div>
      </header>

      <main>
        {page === 'home' && <HomeView />}
        {page === 'semester' && semester && <SemesterView semester={semester} />}
        <Suspense fallback={<div className="page-loading"><Loader /></div>}>
        {page === 'subject' && semester && subject && (
          <SubjectView key={subject.id} semester={semester} subject={subject} requestedFile={initialFile} />
        )}
        {page === 'about' && <AboutView />}
        {page === 'contributors' && <ContributorsView />}
        {page === 'contributing' && <ContributingView />}
        {page === 'privacy' && <PrivacyView />}
        {page === 'feedback' && <FeedbackView />}
        {page === 'send-paper' && <SendPaperView />}
        {page === 'past-questions' && <PastQuestionsIndexView />}
        {page === 'pokhara-university' && <PokharaUniversityView />}
        {page === 'be-computer-engineering' && <BeceView />}
        {page === 'notes' && <NotesIndexView />}
        {page === 'past-questions-semester' && <PastQuestionsPage key={`${pastQuestions!.semester.id}:${third ?? ''}`} semester={pastQuestions!.semester} subject={pastSubject} requestedFile={initialPaper} />}
        {page === 'cgpa-calculator' && <CgpaView />}
        {page === 'pu-grading-system' && <GradingGuideView />}
        {page === 'syllabus' && <SyllabusView />}
        {page === 'analytics' && <AnalyticsView />}
        {page === 'sponsor' && <SponsorView />}
        {page === 'account' && <AccountView />}
        {page === 'syllabus-semester' && <SyllabusView semesterId={syllabusSemester!.id} />}
        {page === 'not-found' && <NotFoundView />}
        </Suspense>
      </main>

      {page !== 'subject' && <Footer />}
      <TipJar />
    </div>
  );
}

export default App;
