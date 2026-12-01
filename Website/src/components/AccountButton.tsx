import { LogIn, UserRound } from 'lucide-react';
import { Link } from '@/components/Link';
import { accountsEnabled, signIn, useAccount } from '@/content/account';

/** Sign-in is new: marked "Beta" wherever it's offered. */
export const BetaBadge = () => <span className="beta-badge">Beta</span>;

/** The person's Google picture, or their first initial. */
export function Avatar({ name, photo, size = 28 }: { name: string; photo: string | null; size?: number }) {
  return photo
    ? <img className="account-avatar" src={photo} alt="" width={size} height={size} referrerPolicy="no-referrer" />
    : <span className="account-avatar account-avatar-initial" style={{ width: size, height: size }} aria-hidden="true">{(name.trim()[0] ?? '?').toUpperCase()}</span>;
}

/** Top bar (computers and tablets): "Sign in · Beta", or the signed-in person's picture linking to /account. */
export function AccountButton() {
  const { status, user } = useAccount();
  if (!accountsEnabled) return null;
  if (status === 'signed-in' && user) {
    return (
      <Link to="/account" className="account-button account-button-in" title={`Your account (${user.name || user.email})`} aria-label="Your account">
        <Avatar name={user.name || user.email} photo={user.photo} />
      </Link>
    );
  }
  return (
    <button type="button" className="account-button" onClick={() => void signIn()} disabled={status === 'checking'} title="Sign in with Google (optional)">
      {status === 'checking' ? <UserRound size={15} /> : <LogIn size={15} />}
      <span>Sign in</span>
      <BetaBadge />
    </button>
  );
}
