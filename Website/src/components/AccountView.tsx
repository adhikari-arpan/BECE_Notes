import { useState, type ReactNode } from 'react';
import { BookOpen, Building2, CheckCircle2, Clock, Download, FileStack, Github, GraduationCap, LogOut, Pencil, Send, Settings, Star, Trash2, X } from 'lucide-react';
import { PageHero } from '@/components/PageHero';
import { Loader } from '@/components/Loader';
import { Link } from '@/components/Link';
import { Avatar, BetaBadge } from '@/components/AccountButton';
import { ProfileForm } from '@/components/ProfileForm';
import { GoogleLogo } from '@/components/GoogleLogo';
import { SignInPerks } from '@/components/SignInDialog';
import { AccountFileList } from '@/components/AccountFileList';
import { MAX_STARRED_FILES } from '@/components/FileStarButton';
import { accountsEnabled, collegeName, deleteAccount, downloadMyData, signIn, signOut, toggleFavorite, toggleMark, useAccount, type AccountUser, type Profile } from '@/content/account';
import { favoriteSubjects } from '@/content/favorites';
import { markedFiles, paperTotals } from '@/content/fileIndex';
import { semesters, subjectPath } from '@/content/notes';
import { navigate } from '@/content/router';
import '@/components/SignInDialog.css';
import './AccountView.css';

/** /account: sign in, or the signed-in person's dashboard. Not indexed (see App.tsx). */
export function AccountView() {
  const { status, user, profile, error } = useAccount();

  return (
    <>
      <section className="semester-page-header content-page-header section-wrap pqi-header">
        <PageHero title={<>Your <em>Account</em></>} kicker="Optional · Beta" lead="Your subjects, progress and saved grades, on every device. Every note stays free without an account." />
      </section>

      <section className="content-page section-wrap account-page">
        {!accountsEnabled ? (
          <p className="account-note">Accounts aren’t available right now.</p>
        ) : status === 'checking' && !user ? (
          <div className="account-loading"><Loader label="Checking your sign-in…" /></div>
        ) : status !== 'signed-in' || !user ? (
          <div className="acc-signin">
            <div className="acc-signin-text">
              <h2>Sign in to BECE Vault <BetaBadge /></h2>
              <p>Free and optional: every note and past paper stays open without an account. Signing in keeps your subjects, progress and grades with you on every device.</p>
              <button type="button" className="account-google" onClick={() => void signIn()} disabled={status === 'checking'}>
                <GoogleLogo size={22} /> Continue with Google
              </button>
              {error && <p className="account-error" role="alert">{error}</p>}
              <p className="account-note">We never see your password. See the <Link to="/privacy">privacy policy</Link> for what’s saved.</p>
            </div>
            <SignInPerks />
          </div>
        ) : (
          profile ? <Dashboard user={user} profile={profile} error={error} /> : <div className="account-loading"><Loader label="Loading your account…" /></div>
        )}
      </section>
    </>
  );
}

function Dashboard({ user, profile, error }: { user: AccountUser; profile: Profile; error: string | null }) {
  const isNew = !profile.batch && !profile.college && !profile.semester;
  const [editing, setEditing] = useState(isNew);
  const subjects = favoriteSubjects(profile);
  const starredFiles = markedFiles(profile.starredFiles);
  const solved = markedFiles(profile.solved).filter((f) => f.kind === 'paper');
  const recent = markedFiles(profile.recent);
  const sent = Object.values(profile.sent ?? {}).sort((a, b) => b.at - a.at);
  const semester = profile.semester === 'done' ? 'Graduated' : semesters.find((s) => s.id === profile.semester)?.label;
  const college = collegeName(profile.college, profile.collegeOther);

  return (
    <>
      {/* Who you are, at a glance */}
      <div className="acc-banner">
        <div className="acc-banner-main">
          <span className="acc-avatar"><Avatar name={user.name || user.email} photo={user.photo} size={72} /></span>
          <div className="acc-who">
            <h2>{profile.name || user.name || 'Your account'} <BetaBadge /></h2>
            <span className="acc-email">{user.email}</span>
            <div className="acc-chips">
              {profile.batch && <span className="acc-chip"><GraduationCap size={13} /> Batch {profile.batch}</span>}
              {college && <span className="acc-chip" title={college}><Building2 size={13} /> {college}</span>}
              {semester && <span className="acc-chip"><BookOpen size={13} /> {semester}</span>}
              {isNew && !editing && <button type="button" className="acc-chip acc-chip-add" onClick={() => setEditing(true)}>+ Add batch, college and semester</button>}
            </div>
          </div>
          <div className="acc-banner-actions">
            <button type="button" className="acc-ghost" onClick={() => setEditing((e) => !e)} aria-expanded={editing}><Pencil size={14} /> Edit profile</button>
            <button type="button" className="acc-ghost" onClick={() => void signOut()}><LogOut size={14} /> Sign out</button>
          </div>
        </div>
        <dl className="acc-stats">
          <div><dt><Star size={14} /> Subjects</dt><dd>{subjects.length}</dd></div>
          <div><dt><FileStack size={14} /> Starred files</dt><dd>{starredFiles.length}</dd></div>
          <div><dt><CheckCircle2 size={14} /> Papers solved</dt><dd>{solved.length}</dd></div>
          <div><dt><Send size={14} /> Papers sent</dt><dd>{sent.length}</dd></div>
        </dl>
      </div>
      {error && <p className="account-error" role="alert">{error}</p>}

      {editing && <ProfileForm key={user.uid} profile={profile} onDone={() => setEditing(false)} />}

      <div className="acc-grid">
        <div className="acc-col">
          <Panel icon={<Star size={16} />} title="Your subjects" tone="gold" count={subjects.length}>
            {subjects.length ? (
              <div className="acc-subjects">
                {subjects.map(({ semester: sem, subject }) => (
                  <div key={subject.id} className="acc-subject">
                    <Link to={subjectPath(sem, subject)}>
                      <span className="acc-subject-icon" aria-hidden="true">{subject.icon}</span>
                      <span className="acc-subject-text"><strong>{subject.name}</strong><small>{sem.label}</small></span>
                    </Link>
                    <button type="button" onClick={() => void toggleFavorite(subject.id)} aria-label={`Remove ${subject.name}`} title="Remove"><X size={14} /></button>
                  </div>
                ))}
              </div>
            ) : <Empty>Open a subject and press <b>☆ Star</b>: it shows here and at the top of the home page.</Empty>}
          </Panel>

          <Panel icon={<CheckCircle2 size={16} />} title="Past paper progress" tone="green" count={solved.length}>
            {solved.length ? <Progress solved={solved.map((f) => f.where)} /> : <Empty>Open a past paper and press <b>Mark solved</b> to track your practice.</Empty>}
          </Panel>

          <Panel icon={<FileStack size={16} />} title="Starred files" tone="blue" count={starredFiles.length}>
            {starredFiles.length
              ? <AccountFileList files={starredFiles} onRemove={(f) => void toggleMark('starredFiles', f.key, MAX_STARRED_FILES)} />
              : <Empty>Press the ☆ beside any open note or past paper to keep it here.</Empty>}
          </Panel>
        </div>

        <div className="acc-col acc-side">
          <Panel icon={<Clock size={16} />} title="Recently opened" tone="purple">
            {recent.length ? <AccountFileList files={recent} /> : <Empty>The last files you open show here, on every device.</Empty>}
          </Panel>

          <Panel icon={<Send size={16} />} title="Papers you sent" tone="teal" count={sent.length}>
            {sent.length ? (
              <ul className="acc-sent">
                {sent.map((p, i) => (
                  <li key={`${p.at}-${i}`}>
                    <span><strong>{p.file.split('/').pop()}</strong><small>{new Date(p.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</small></span>
                    {p.pr && <a href={p.pr} target="_blank" rel="noreferrer" className="account-pr"><Github size={13} /> Status</a>}
                  </li>
                ))}
              </ul>
            ) : <Empty><Link to="/send-paper">Send a past paper</Link> while signed in and it’s credited to you here.</Empty>}
          </Panel>

          <DataPanel />
        </div>
      </div>
    </>
  );
}

/** A titled section with a coloured icon. */
function Panel({ icon, title, tone, count, children }: { icon: ReactNode; title: string; tone: string; count?: number; children: ReactNode }) {
  return (
    <section className={`acc-panel acc-tone-${tone}`}>
      <h3><span className="acc-panel-icon">{icon}</span> {title}{count ? <span className="acc-count">{count}</span> : null}</h3>
      {children}
    </section>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <p className="acc-empty">{children}</p>;

/** Solved papers per subject, as bars of solved / all papers. */
function Progress({ solved }: { solved: string[] }) {
  const totals = paperTotals();
  const counts = new Map<string, number>();
  for (const where of solved) counts.set(where, (counts.get(where) ?? 0) + 1);
  return (
    <ul className="acc-progress">
      {[...counts].sort((a, b) => b[1] - a[1]).map(([where, n]) => {
        const total = Math.max(totals.get(where) ?? n, n);
        const [subject, sem] = where.split(' past paper · ');
        return (
          <li key={where}>
            <div className="acc-progress-label"><span>{subject} <small>{sem}</small></span><b>{n} / {total}</b></div>
            <span className="acc-bar"><span style={{ width: `${Math.round((n / total) * 100)}%` }} /></span>
          </li>
        );
      })}
    </ul>
  );
}

/** Download my data and delete account. */
function DataPanel() {
  const [busy, setBusy] = useState<'export' | 'delete' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const exportData = async () => {
    setBusy('export');
    setMessage(null);
    try {
      await downloadMyData();
    } catch {
      setMessage('Couldn’t download your data. Please try again.');
    } finally {
      setBusy(null);
    }
  };
  const remove = async () => {
    if (!window.confirm('Delete your BECE Vault account and everything saved in it? This can’t be undone.')) return;
    setBusy('delete');
    setMessage(null);
    try {
      await deleteAccount();
      navigate('/');
    } catch {
      setMessage('Couldn’t delete your account. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Panel icon={<Settings size={16} />} title="Your data" tone="grey">
      <p className="acc-empty">Everything saved in your account (profile, stars, progress, CGPA, papers sent) is yours.</p>
      <div className="acc-settings">
        <button type="button" className="account-secondary" onClick={() => void exportData()} disabled={busy !== null}>
          <Download size={15} /> {busy === 'export' ? 'Preparing…' : 'Download my data'}
        </button>
        <button type="button" className="account-delete" onClick={() => void remove()} disabled={busy !== null}>
          <Trash2 size={15} /> {busy === 'delete' ? 'Deleting…' : 'Delete account'}
        </button>
      </div>
      {message && <p className="account-error" role="alert">{message}</p>}
    </Panel>
  );
}

