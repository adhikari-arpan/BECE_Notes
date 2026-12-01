import { Star, X } from 'lucide-react';
import { Link } from '@/components/Link';
import { toggleFavorite, type Profile } from '@/content/account';
import { favoriteSubjects } from '@/content/favorites';
import { subjectPath } from '@/content/notes';

/** /account: the starred subjects, each removable. */
export function StarredSubjects({ profile }: { profile: Profile }) {
  const list = favoriteSubjects(profile);
  return (
    <div className="account-card">
      <h3><Star size={17} /> Starred subjects</h3>
      {list.length === 0 ? (
        <p>None yet. Open a subject and press <b>Star</b>: it then shows at the top of the home page.</p>
      ) : (
        <ul className="account-starred">
          {list.map(({ semester, subject }) => (
            <li key={subject.id}>
              <Link to={subjectPath(semester, subject)}>
                <span aria-hidden="true">{subject.icon}</span> {subject.name} <small>{semester.label}</small>
              </Link>
              <button type="button" onClick={() => void toggleFavorite(subject.id)} aria-label={`Remove ${subject.name}`} title="Remove"><X size={15} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
