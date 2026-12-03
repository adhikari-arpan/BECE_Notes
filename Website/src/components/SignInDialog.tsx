import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Calculator, CheckCircle2, Clock, GraduationCap, Send, Star, X, type LucideIcon } from 'lucide-react';
import type { CSSProperties } from 'react';
import { GoogleLogo } from '@/components/GoogleLogo';
import { Link } from '@/components/Link';
import { Logo } from '@/components/Logo';
import { BetaBadge } from '@/components/AccountButton';
import { closeSignIn, signIn, useAccount } from '@/content/account';
import './SignInDialog.css';

/** Each perk has its own colour (light, dark) for its icon tile. */
const FEATURES: { icon: LucideIcon; title: string; text: string; tone: [string, string] }[] = [
  { icon: Star, title: 'Star what you need', text: 'Subjects, notes and papers, pinned to your home page', tone: ['#d49b12', '#f0c34a'] },
  { icon: GraduationCap, title: 'Your semester', text: 'Its subjects, one tap away', tone: ['#2f6fd6', '#7fb0ff'] },
  { icon: Clock, title: 'Pick up where you left off', text: 'Your last files, on any device', tone: ['#7c4dcc', '#b79cff'] },
  { icon: CheckCircle2, title: 'Track solved papers', text: 'See your progress per subject', tone: ['#1f8a55', '#6fdca0'] },
  { icon: Calculator, title: 'CGPA, saved', text: 'Your grades follow you everywhere', tone: ['#d2582a', '#ff9d72'] },
  { icon: Send, title: 'Get credit', text: 'Papers you send, listed under your name', tone: ['#0f8a8a', '#5fd6d6'] },
];

/** The perks as coloured cards: in the sign-in window and on /account when signed out. */
export function SignInPerks() {
  return (
    <ul className="signin-features">
      {FEATURES.map(({ icon: Icon, title, text, tone }, i) => (
        <li key={title} style={{ '--tone': tone[0], '--tone-dark': tone[1], animationDelay: `${60 + i * 40}ms` } as CSSProperties}>
          <span className="signin-icon"><Icon size={17} /></span>
          <strong>{title}</strong>
          <small>{text}</small>
        </li>
      ))}
    </ul>
  );
}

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
        <SignInPerks />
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
