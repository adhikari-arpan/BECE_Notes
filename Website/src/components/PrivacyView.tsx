import { BarChart3, Cookie, Database, ExternalLink, FileLock2, FileUp, HardDrive, Mail, Megaphone, MessageSquareHeart, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { Link } from '@/components/Link';
import { PageHero } from '@/components/PageHero';
import { openCookieSettings } from '@/content/consent';

const CONTACT_EMAIL = 'adhikariarpan2063@gmail.com';
const EFFECTIVE_DATE = 'December 2, 2026';

export function PrivacyView() {
  return (
    <>
      <section className="semester-page-header content-page-header section-wrap pqi-header">
        <PageHero
          title={<>Privacy <em>Policy</em></>}
          kicker="Legal"
          lead="What BECE Vault stores, why, and how you stay in control."
        />
      </section>

      <section className="content-page section-wrap">
        <div className="content-page-body">
          <div className="content-page-section">
            <p className="content-page-lead">
              BECE Vault (notes.arpanadhikari7.com.np) is a free study-notes website. You don't need an account, and we
              don't ask for your name, email or any other personal details to use it. Signing in is optional (see
              “Optional account” below).
            </p>
            <p>
              This page explains what little information is collected when you visit, why, and the choices you have.
              Effective date: <strong>{EFFECTIVE_DATE}</strong>.
            </p>
          </div>

          <div className="content-page-section">
            <h3><Database size={18} /> Visit counters</h3>
            <p>
              The site shows how many visitors and page visits it has had. To count them, your browser sends an anonymous
              “+1” to a Firebase Realtime Database (a Google service). Only the running totals are stored — no names, no IP
              addresses and nothing that identifies you. The same anonymous counts are also kept per part of the site and
              per subject (for example “Past questions” or “DBMS”), per kind of device (phone, tablet or computer) and per
              kind of site a visitor came from (for example Google or Facebook; the full address isn’t kept) and per
              country. The country is worked out by our host, Vercel, from the request; only the country is used, and your
              IP address isn’t stored. To avoid
              double-counting, your browser remembers the time it was last counted. “Was this helpful?” votes on files are counted the
              same anonymous way, and your browser remembers which files you voted on so each file gets one vote from you. Visit counting always runs and is not
              affected by your cookie choice.
            </p>
          </div>

          <div className="content-page-section">
            <h3><Users size={18} /> Optional account (beta)</h3>
            <p>
              You can sign in with your Google account to star subjects and show them on the home page. Sign-in is handled by
              Firebase Authentication (a Google service); we never see your Google password. If you sign in, we store, in
              the same Firebase database:
            </p>
            <ul>
              <li><ShieldCheck size={16} /> Your name and email address and your Google profile picture link, as Google gives them</li>
              <li><ShieldCheck size={16} /> Your batch, college and current semester, if you choose to add them</li>
              <li><ShieldCheck size={16} /> The subjects and files you star, past papers you mark solved and the last few files you opened</li>
              <li><ShieldCheck size={16} /> Your CGPA calculator grades, so they follow you to other devices</li>
              <li><ShieldCheck size={16} /> Past papers you send while signed in, with their review links</li>
              <li><ShieldCheck size={16} /> The last day and month you used the site while signed in</li>
            </ul>
            <p>
              Only you can read your profile; the database rules block everyone else. For the site's statistics we count
              signed-in members anonymously: how many accounts exist, how many members were active each day and month, and
              how many per batch, college and semester. These counts are plain “+1” numbers with no name or account attached. You can
              download everything saved in your account, or delete your account any time, on the{' '}
              <Link to="/account">account page</Link>; deleting removes your profile and your sign-in.
            </p>
          </div>

          <div className="content-page-section">
            <h3><HardDrive size={18} /> Stored on your device</h3>
            <p>
              If you accept cookies, some features save small pieces of information in your own browser (local storage). This
              data stays on your device, is never sent to us, and you can delete it any time by clearing your browser's site
              data or by declining cookies. If you don't accept, these features still work but forget everything when you
              close or reload the site:
            </p>
            <ul>
              <li><ShieldCheck size={16} /> Your light/dark theme choice and file-list width</li>
              <li><ShieldCheck size={16} /> Highlights you make on PDFs (kept only in this browser)</li>
              <li><ShieldCheck size={16} /> The page you last reached in each PDF, so it reopens where you left off (kept only in this browser)</li>
              <li><ShieldCheck size={16} /> Grades and SGPAs you enter in the CGPA calculator (kept only in this browser)</li>
            </ul>
          </div>

          <div className="content-page-section">
            <h3><BarChart3 size={18} /> Analytics</h3>
            <p>To understand how the site is used and keep it fast, we always use the following (they are not part of the cookie choice):</p>
            <ul>
              <li>
                <ShieldCheck size={16} />
                <span>
                  <strong>Google Analytics</strong> (via Firebase), which uses cookies to collect information such as pages
                  visited, time on site, approximate location (country/city), device and browser. Google processes this data
                  under the{' '}
                  <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google Privacy Policy</a>.
                  You can opt out with the{' '}
                  <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noreferrer">Google Analytics opt-out browser add-on</a>.
                </span>
              </li>
              <li>
                <ShieldCheck size={16} />
                <span>
                  <strong>Vercel Web Analytics and Speed Insights</strong>, which measure page views and loading speed without
                  cookies and without identifying individual visitors.
                </span>
              </li>
            </ul>
          </div>

          <div className="content-page-section">
            <h3><Megaphone size={18} /> Advertising</h3>
            <p>This site may show ads served by Google AdSense to help cover its costs. When ads are shown:</p>
            <ul>
              <li>
                <ShieldCheck size={16} />
                <span>Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites.</span>
              </li>
              <li>
                <ShieldCheck size={16} />
                <span>
                  Google's use of advertising cookies enables it and its partners to serve ads to you based on your visits to
                  this site and/or other sites on the Internet.
                </span>
              </li>
              <li>
                <ShieldCheck size={16} />
                <span>
                  You may opt out of personalized advertising by visiting{' '}
                  <a href="https://adssettings.google.com" target="_blank" rel="noreferrer">Google Ads Settings</a>. You can
                  also opt out of some third-party vendors' use of cookies for personalized advertising at{' '}
                  <a href="https://www.aboutads.info/choices" target="_blank" rel="noreferrer">www.aboutads.info</a>.
                </span>
              </li>
              <li>
                <ShieldCheck size={16} />
                <span>
                  Learn more in{' '}
                  <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">
                    How Google uses information from sites that use its services
                  </a>.
                </span>
              </li>
            </ul>
            <p>When ads are shown, visitors from the European Economic Area, the UK and Switzerland are asked for consent before personalized ads are shown.</p>
          </div>

          <div className="content-page-section">
            <h3><Cookie size={18} /> Cookies</h3>
            <p>
              On your first visit, a bar at the bottom of the screen asks whether you allow cookies. This choice covers the
              features that remember things on your device: your theme, file-list width, CGPA grades, PDF highlights and your reading position in PDFs.
              Until you press <strong>Accept</strong>, they work only for the current visit and nothing is saved.{' '}
              <strong>Decline</strong> keeps it that way and erases anything these features saved before. Site statistics
              (Google Analytics, Vercel Analytics and the visit counters) are always collected and are not affected by this
              choice; Google Analytics and, when ads are shown, Google and its advertising partners set their own cookies,
              as described above.
            </p>
            <p>
              You can change your choice at any time with{' '}
              <button className="content-inline-link" onClick={openCookieSettings}>Cookie settings</button> in the site
              footer, or block and delete cookies in your browser settings. Your choice itself is remembered in your browser
              so we don't ask on every visit.
            </p>
          </div>

          <div className="content-page-section">
            <h3><ExternalLink size={18} /> Third-party services</h3>
            <p>
              To load and display notes, your browser connects directly to these services, which may log basic technical
              information such as your IP address under their own privacy policies:
            </p>
            <ul>
              <li><ShieldCheck size={16} /> <span><strong>GitHub</strong> — note files are stored in and loaded from a public GitHub repository.</span></li>
              <li><ShieldCheck size={16} /> <span><strong>Vercel</strong> — hosts the website.</span></li>
              <li><ShieldCheck size={16} /> <span><strong>Microsoft Office viewer</strong> — shows previews of Word and PowerPoint files.</span></li>
              <li><ShieldCheck size={16} /> <span><strong>Google Fonts</strong> — provides the fonts used on the site.</span></li>
              <li><ShieldCheck size={16} /> <span><strong>eSewa and Khalti</strong> — optional “Buy me a Chiya” tips are paid directly in the eSewa or Khalti app by scanning a QR code. This site never sees or stores any payment details.</span></li>
            </ul>
          </div>

          <div className="content-page-section">
            <h3><FileLock2 size={18} /> Downloads</h3>
            <p>
              When you download or print a PDF or image, a small “Downloaded from notes.arpanadhikari7.com.np” line is added
              to it. This happens entirely inside your browser; the file is not sent to us.
            </p>
          </div>

          <div className="content-page-section">
            <h3><MessageSquareHeart size={18} /> Feedback form</h3>
            <p>
              If you use the <Link to="/feedback">feedback form</Link>, the topic, your message and the name you type (or
              “Anonymous” if you leave it blank) are sent through <a href="https://formspree.io" target="_blank" rel="noreferrer">Formspree</a> and
              delivered to us by email. No email address is asked for. Please don’t include personal details you don’t want to share.
            </p>
          </div>

          <div className="content-page-section">
            <h3><FileUp size={18} /> Sending a past paper</h3>
            <p>
              When you <Link to="/send-paper">send a paper</Link>, the file, the subject and exam, and the name and college you type
              (all optional except the paper) go into a public pull request on <a href="https://github.com/adhikari-arpan/BECE-Vault" target="_blank" rel="noreferrer">GitHub</a> for
              review, and your name is credited with the paper. If you add an email address, it’s used only for two emails about that
              paper (“received” and “it’s live”), sent through <a href="https://resend.com" target="_blank" rel="noreferrer">Resend</a>. The address is stored
              only in encrypted form, never shown, and not used for anything else.
            </p>
          </div>

          <div className="content-page-section">
            <h3><Users size={18} /> Children</h3>
            <p>
              This site is intended for university students. We do not knowingly collect personal information from children
              under 13.
            </p>
          </div>

          <div className="content-page-section">
            <h3><RefreshCw size={18} /> Changes to this policy</h3>
            <p>
              If this policy changes — for example when a new service is added — this page will be updated and the effective
              date above will change.
            </p>
          </div>

          <div className="content-page-section">
            <h3><Mail size={18} /> Contact</h3>
            <p>
              Questions about this policy or your data: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
