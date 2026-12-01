import { Star } from 'lucide-react';
import { accountsEnabled, isFavorite, toggleFavorite, useAccount } from '@/content/account';

/** ☆ on a subject page: stars it for the home page's "Your subjects" (signs in first if needed). */
export function FavoriteButton({ subjectId, subjectName }: { subjectId: string; subjectName: string }) {
  const { status, profile } = useAccount();
  if (!accountsEnabled) return null;
  const on = isFavorite(profile, subjectId);
  const label = on ? `Remove ${subjectName} from your subjects` : status === 'signed-in' ? `Add ${subjectName} to your subjects` : `Sign in to add ${subjectName} to your subjects`;
  return (
    <button
      type="button"
      className={`favorite-button ${on ? 'is-on' : ''}`}
      onClick={() => void toggleFavorite(subjectId)}
      disabled={status === 'checking'}
      aria-pressed={on}
      aria-label={label}
      title={label}
    >
      <Star size={15} fill={on ? 'currentColor' : 'none'} />
      <span>{on ? 'Starred' : 'Star'}</span>
    </button>
  );
}
