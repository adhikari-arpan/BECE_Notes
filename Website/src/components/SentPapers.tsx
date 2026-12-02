import { Github, Send } from 'lucide-react';
import { Link } from '@/components/Link';
import type { Profile } from '@/content/account';

/** /account: past papers this person sent while signed in, with their pull requests. */
export function SentPapers({ profile }: { profile: Profile }) {
  const sent = Object.values(profile.sent ?? {}).sort((a, b) => b.at - a.at);
  return (
    <div className="account-card">
      <h3><Send size={17} /> Papers you sent</h3>
      {sent.length ? (
        <>
          <p>Thank you! {sent.length === 1 ? 'This paper is' : `These ${sent.length} papers are`} credited to you.</p>
          <ul className="account-solved">
            {sent.map((p, i) => (
              <li key={`${p.at}-${i}`}>
                <span>{p.file.split('/').pop()} <small>· {new Date(p.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</small></span>
                {p.pr && <a href={p.pr} target="_blank" rel="noreferrer" className="account-pr"><Github size={13} /> Status</a>}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>None yet. <Link to="/send-paper">Send a past paper</Link> while signed in and it’s listed here with your name.</p>
      )}
    </div>
  );
}
