import { useState } from 'react';
import { Download, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { PageHero } from '@/components/PageHero';
import { Loader } from '@/components/Loader';
import { Link } from '@/components/Link';
import { Avatar, BetaBadge } from '@/components/AccountButton';
import { ProfileForm } from '@/components/ProfileForm';
import { GoogleLogo } from '@/components/GoogleLogo';
import { StarredSubjects } from '@/components/StarredSubjects';
import { StarredFiles } from '@/components/StarredFiles';
import { SolvedSummary } from '@/components/SolvedButton';
import { SentPapers } from '@/components/SentPapers';
import { accountsEnabled, deleteAccount, downloadMyData, signIn, signOut, useAccount } from '@/content/account';
import { navigate } from '@/content/router';
import './AccountView.css';

/** /account: sign in, or the signed-in person's profile. Not indexed (see App.tsx). */
export function AccountView() {
  const { status, user, profile, error } = useAccount();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const exportData = async () => {
    setExporting(true);
    setExportError(null);
    try {
      await downloadMyData();
    } catch {
      setExportError('Couldn’t download your data. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete your BECE Vault account and everything saved in it? This can’t be undone.')) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount();
      navigate('/');
    } catch {
      setDeleteError('Couldn’t delete your account. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <section className="semester-page-header content-page-header section-wrap pqi-header">
        <PageHero title={<>Your <em>Account</em></>} kicker="Optional · Beta" lead="Sign in to save your subjects. Every note stays free and open without an account." />
      </section>

      <section className="content-page section-wrap account-page">
        {!accountsEnabled ? (
          <p className="account-note">Accounts aren’t available right now.</p>
        ) : status === 'checking' && !user ? (
          <div className="account-loading"><Loader label="Checking your sign-in…" /></div>
        ) : status !== 'signed-in' || !user ? (
          <div className="account-card account-signin">
            <h2>Sign in to BECE Vault <BetaBadge /></h2>
            <ul className="account-perks">
              <li><ShieldCheck size={16} /> Optional: you can read and download everything without it</li>
              <li><ShieldCheck size={16} /> Sign in with your Google account; we never see your password</li>
              <li><ShieldCheck size={16} /> Delete your account and its data any time</li>
            </ul>
            <button type="button" className="account-google" onClick={() => void signIn()} disabled={status === 'checking'}>
              <GoogleLogo size={22} /> Continue with Google
            </button>
            {error && <p className="account-error" role="alert">{error}</p>}
            <p className="account-note">See the <Link to="/privacy">privacy policy</Link> for what’s saved.</p>
          </div>
        ) : (
          <>
            <div className="account-card account-who">
              <Avatar name={user.name || user.email} photo={user.photo} size={56} />
              <div className="account-who-text">
                <strong>{user.name || 'Your account'} <BetaBadge /></strong>
                <span>{user.email}</span>
              </div>
              <button type="button" className="account-secondary" onClick={() => void signOut()}><LogOut size={15} /> Sign out</button>
            </div>
            {error && <p className="account-error" role="alert">{error}</p>}

            {profile && <ProfileForm key={user.uid} profile={profile} />}
            {profile && <StarredSubjects profile={profile} />}
            {profile && <StarredFiles profile={profile} />}
            {profile && <SolvedSummary solved={profile.solved} />}
            {profile && <SentPapers profile={profile} />}

            <div className="account-card">
              <h3><Download size={17} /> Your data</h3>
              <p>Download everything saved in your account (profile, starred subjects and files, solved papers, CGPA, papers sent) as one file.</p>
              <button type="button" className="account-secondary" onClick={() => void exportData()} disabled={exporting}>
                <Download size={15} /> {exporting ? 'Preparing…' : 'Download my data'}
              </button>
              {exportError && <p className="account-error" role="alert">{exportError}</p>}
            </div>

            <div className="account-card account-danger">
              <h3>Delete account</h3>
              <p>Removes your profile and everything saved in it, then your sign-in. This can’t be undone.</p>
              <button type="button" className="account-delete" onClick={() => void remove()} disabled={deleting}>
                <Trash2 size={15} /> {deleting ? 'Deleting…' : 'Delete my account'}
              </button>
              {deleteError && <p className="account-error" role="alert">{deleteError}</p>}
            </div>
          </>
        )}
      </section>
    </>
  );
}
