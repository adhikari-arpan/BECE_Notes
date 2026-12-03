import { Cloud, X } from 'lucide-react';
import { openSignIn, useAccount } from '@/content/account';
import { hideSignInNudge, useSignInNudge } from '@/content/signInNudge';
import { useConsent } from '@/content/consent';
import { useTipJar } from '@/content/tipJar';

/** "Sign in to save your progress": bottom-left, after a few files opened while signed out. */
export function SignInNudge() {
  const visible = useSignInNudge();
  const { status, dialogOpen } = useAccount();
  const { bannerOpen } = useConsent();
  const tip = useTipJar();
  // Never on top of the cookie banner, the chiya note or the sign-in window.
  if (!visible || status !== 'signed-out' || dialogOpen || bannerOpen || tip.nudge || tip.open) return null;
  return (
    <div className="signin-nudge" role="status">
      <span className="signin-nudge-icon"><Cloud size={18} /></span>
      <p><strong>Sign in to save your progress</strong>Keep your subjects, solved papers and CGPA on every device. Free and optional.</p>
      <button type="button" className="signin-nudge-cta" onClick={() => { hideSignInNudge(false); openSignIn(); }}>Sign in</button>
      <button type="button" className="signin-nudge-close" onClick={() => hideSignInNudge(true)} aria-label="Dismiss"><X size={15} /></button>
    </div>
  );
}
