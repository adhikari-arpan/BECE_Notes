import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { BookMarked, Calculator, CheckCircle2, Clock, GraduationCap, Send, Star, X } from 'lucide-react';
import { GoogleLogo } from '@/components/GoogleLogo';
import { Link } from '@/components/Link';
import { Logo } from '@/components/Logo';
import { BetaBadge } from '@/components/AccountButton';
import { closeSignIn, signIn, useAccount } from '@/content/account';
import './SignInDialog.css';

const FEATURES = [
  { icon: Star, title: 'Your subjects', text: 'Star subjects and they wait for you at the top of the home page.' },
  { icon: GraduationCap, title: 'Your semester', text: 'Pick your semester and its subjects are one tap away.' },
  { icon: Clock, title: 'Continue where you left off', text: 'Your last opened notes and papers, on every device.' },
  { icon: BookMarked, title: 'Star single files', text: 'Keep the exact notes and past papers you need.' },
  { icon: CheckCircle2, title: 'Track solved papers', text: 'Mark past papers solved and see your progress per subject.' },
  { icon: Calculator, title: 'CGPA saved', text: 'Your calculator grades follow you to any device.' },
  { icon: Send, title: 'Credit for papers you send', text: 'Papers you send are listed under your name.' },
];

/** "Sign in to BECE Vault": what an account adds, then Continue with Google. Opened by every sign-in button. */
export function SignInDialog() {
  const { dialogOpen, status, error } = useAccount();
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!dialogOpen) return;
    button.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeSignIn();
    document.addEventListener('keydown', onKey);
    // Lock the page, padded by the scrollbar's width so it doesn't jump sideways.
    const body = document.body;
    const before = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      document.removeEventListener('keydown', onKey);
      body.style.overflow = before.overflow;
      body.style.paddingRight = before.paddingRight;
    };
  }, [dialogOpen]);

  if (!dialogOpen || typeof document === 'undefined') return null;
  return createPortal(
    <div className="signin-backdrop" onMouseDown={(e) => e.target === e.currentTarget && closeSignIn()}>
      <div className="signin-card" role="dialog" aria-modal="true" aria-labelledby="signin-title">
        <button type="button" className="signin-close" onClick={closeSignIn} aria-label="Close"><X size={18} /></button>
        <div className="signin-head">
          <div className="signin-logo"><Logo /></div>
          <h2 id="signin-title">Sign in to BECE Vault <BetaBadge /></h2>
          <p>Free and optional. Every note and past paper stays open without an account; signing in adds:</p>
        </div>
        <ul className="signin-features">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <span className="signin-icon"><Icon size={16} /></span>
              <span><strong>{title}</strong><small>{text}</small></span>
            </li>
          ))}
        </ul>
        <button ref={button} type="button" className="signin-google" onClick={() => void signIn()} disabled={status === 'checking'}>
          <GoogleLogo size={22} /> {status === 'checking' ? 'Opening Google…' : 'Continue with Google'}
        </button>
        {error && <p className="signin-error" role="alert">{error}</p>}
        <p className="signin-note">We never see your password. Delete your account any time. <Link to="/privacy" onClick={closeSignIn}>Privacy policy</Link></p>
      </div>
    </div>,
    document.body,
  );
}
