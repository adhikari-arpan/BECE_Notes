import { ArrowRight, Star } from 'lucide-react';
import { Link } from '@/components/Link';
import { BetaBadge } from '@/components/AccountButton';
import { useAccount } from '@/content/account';
import { favoriteSubjects } from '@/content/favorites';
import { markedFiles } from '@/content/fileIndex';
import { AccountFileList } from '@/components/AccountFileList';
import { semesterPath, semesters, subjectPath } from '@/content/notes';

/** Home page, signed in only: the subjects this person starred. Google and signed-out visitors never see it. */
export function YourSubjects() {
  const { status, profile } = useAccount();
  if (status !== 'signed-in' || !profile) return null;
  const list = favoriteSubjects(profile);
  const starredFiles = markedFiles(profile.starredFiles);
  const recent = markedFiles(profile.recent);
  const mySemester = semesters.find((s) => s.id === profile.semester);
  const semesterSubjects = mySemester?.subjects.filter((s) => s.kind === 'course' && !s.electiveSlot) ?? [];

  return (
    <section className="your-subjects section-wrap" aria-labelledby="your-subjects-title">
      <div className="your-subjects-head">
        <h2 id="your-subjects-title"><Star size={17} fill="currentColor" /> Your subjects <BetaBadge /></h2>
        <Link to="/account" className="your-subjects-edit">Your account</Link>
      </div>
      {recent.length > 0 && (
        <div className="your-subjects-block your-subjects-recent">
          <h3>Continue where you left off</h3>
          <AccountFileList files={recent} />
        </div>
      )}
      {mySemester && semesterSubjects.length > 0 && (
        <div className="your-subjects-block your-semester">
          <h3>Your semester · <Link to={semesterPath(mySemester)}>{mySemester.label}</Link></h3>
          <div className="your-semester-chips">
            {semesterSubjects.map((subject) => (
              <Link key={subject.id} to={subjectPath(mySemester, subject)} className="your-semester-chip">
                <span aria-hidden="true">{subject.icon}</span> {subject.name}
              </Link>
            ))}
          </div>
        </div>
      )}
      {list.length === 0 ? (
        <p className="your-subjects-empty">Open a subject and press <b><Star size={13} /> Star</b> to keep it here.</p>
      ) : (
        <div className="your-subjects-grid">
          {list.map(({ semester, subject }) => (
            <Link key={subject.id} to={subjectPath(semester, subject)} className="your-subject">
              <span className="your-subject-icon" aria-hidden="true">{subject.icon}</span>
              <span className="your-subject-text">
                <strong>{subject.name}</strong>
                <span>{semester.label}{subject.kind === 'course' && subject.code ? ` · ${subject.code}` : ''}</span>
              </span>
              <ArrowRight size={15} className="your-subject-go" />
            </Link>
          ))}
        </div>
      )}
      {starredFiles.length > 0 && (
        <div className="your-subjects-block">
          <h3>Starred files</h3>
          <AccountFileList files={starredFiles} limit={6} />
          {starredFiles.length > 6 && <Link to="/account" className="your-subjects-edit">See all {starredFiles.length}</Link>}
        </div>
      )}
    </section>
  );
}
