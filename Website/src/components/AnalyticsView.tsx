import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, BookOpen, Check, Code2, Copy, Database, ExternalLink, FileStack, Mail, RefreshCw, ShieldCheck, TrendingDown, TrendingUp, X } from 'lucide-react';
import { PageHero } from '@/components/PageHero';
import { CountUp } from '@/components/CountUp';
import { Loader } from '@/components/Loader';
import { DownloadPitch } from '@/components/DownloadPitch';
import { Link } from '@/components/Link';
import { DB_HOST, loadAnalytics, loadHelpfulness, loadMembers, loadTopPagesToday, type HelpRow, type MembersData, nepalToday, rawCounterUrl, type AnalyticsData, type DayCount, type Row } from '@/content/analytics';
import { BREAKDOWNS_SINCE, COUNTING_SINCE, COUNTRIES_SINCE, PAGES_DAILY_SINCE } from '@/content/visits';
import { SITE_LIBRARY } from '@/content/sponsor';
import { MEMBERS_SINCE } from '@/content/members';
import './AnalyticsView.css';

const CONTACT_EMAIL = 'adhikariarpan2063@gmail.com';
const SITE = 'notes.arpanadhikari7.com.np';

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
const dayLabel = (date: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });
const sum = (days: DayCount[], key: 'visitors' | 'pageViews') => days.reduce((t, d) => t + d[key], 0);
/** A "nice" axis top: 1, 2, 2.5 or 5 × 10^n just above the largest value. */
const niceTop = (max: number) => {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, max)));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= max) ?? max;
};

/** The library itself (from the notes manifest), for the "what's on the site" panel. */
const library = SITE_LIBRARY;

/** /analytics: unlisted (no links anywhere, noindex). Live numbers for the owner and for sponsors. */
export function AnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    loadAnalytics()
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Couldn’t load the counters.'))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  return (
    <>
      <section className="semester-page-header section-wrap pqi-header">
        <PageHero
          title={<>Site <em>Analytics</em></>}
          kicker="BECE Vault · Live numbers"
          lead={`Real, anonymous visit counts for ${SITE}, counted since ${COUNTING_SINCE}.`}
        />
      </section>

      <section className="section-wrap an-page">
        {error && (
          <div className="an-error" role="alert">
            <p>{error}</p>
            <button onClick={load}><RefreshCw size={14} /> Try again</button>
          </div>
        )}
        {!data && loading && <div className="an-loading"><Loader label="Reading the counters…" /></div>}
        {data && <Dashboard data={data} loading={loading} onRefresh={load} />}
      </section>
    </>
  );
}

function Dashboard({ data, loading, onRefresh }: { data: AnalyticsData; loading: boolean; onRefresh: () => void }) {
  const { daily } = data;
  const today = daily[daily.length - 1];
  const last30 = daily.slice(-30);
  const prev30 = daily.length >= 60 ? daily.slice(-60, -30) : null;
  const last7 = daily.slice(-7);
  const prev7 = daily.length >= 14 ? daily.slice(-14, -7) : null;
  const avgDaily = last30.length ? Math.round(sum(last30, 'visitors') / last30.length) : 0;
  const busiest = daily.reduce<DayCount | null>((b, d) => (!b || d.visitors > b.visitors ? d : b), null);
  const pagesPerVisit = data.visitors ? data.pageViews / data.visitors : 0;
  const change = (now: DayCount[], before: DayCount[] | null) => {
    if (!before) return null;
    const a = sum(now, 'visitors');
    const b = sum(before, 'visitors');
    return b ? Math.round(((a - b) / b) * 100) : null;
  };
  const change7 = change(last7, prev7);
  const change30 = change(last30, prev30);
  const spark = (key: 'visitors' | 'pageViews', n: number) => daily.slice(-n).map((d) => d[key]);
  // Running total of visitors: what was counted before the daily counters began, plus each day since.
  const before = Math.max(0, data.visitors - sum(daily, 'visitors'));
  const cumulative = daily.reduce<number[]>((acc, d) => [...acc, (acc[acc.length - 1] ?? before) + d.visitors], []);

  return (
    <>
      <div className="an-toolbar">
        <span className="an-live">
          <span className="an-dot" aria-hidden="true" /> Live · loaded {data.loadedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
          <a
            href="#verify"
            className="an-verified"
            onClick={(e) => {
              // Open the (collapsed) verify section, then scroll to it.
              e.preventDefault();
              const el = document.getElementById('verify') as HTMLDetailsElement | null;
              if (el) { el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
            }}
          >
            <ShieldCheck size={13} /> Verifiable data
          </a>
        </span>
        <div className="an-toolbar-actions">
          <CopySummary data={data} avgDaily={avgDaily} />
          <DownloadPitch data={data} />
          <button className="an-btn" onClick={onRefresh} disabled={loading}><RefreshCw size={14} className={loading ? 'spin' : undefined} /> Refresh</button>
        </div>
      </div>

      {/* Headline numbers, each with its own recent trend */}
      <div className="an-tiles">
        <Tile label="Total visitors" value={data.visitors} note={`since ${COUNTING_SINCE}`} spark={cumulative.slice(-30)} big />
        <Tile label="Total page visits" value={data.pageViews} note={`${pagesPerVisit.toFixed(1)} pages per visit`} spark={spark('pageViews', 30)} big />
        <Tile label="Visitors, last 30 days" value={sum(last30, 'visitors')} change={change30} note={change30 === null ? 'daily' : 'vs previous 30 days'} spark={spark('visitors', 30)} />
        <Tile label="Visitors, last 7 days" value={sum(last7, 'visitors')} change={change7} note={change7 === null ? 'daily' : 'vs previous 7 days'} spark={spark('visitors', 7)} />
        <Tile label="Average per day" value={avgDaily} note="visitors, last 30 days" />
        <Tile label="Today" value={today?.visitors ?? 0} note={`visitors · ${fmt(today?.pageViews ?? 0)} page visits`} />
        {busiest && <Tile label="Busiest day" value={busiest.visitors} note={dayLabel(busiest.date, { weekday: 'short', day: 'numeric', month: 'short' })} />}
      </div>

      <DailyChart daily={daily} />

      <div className="an-grid">
        {/* Two columns, in pairs: today, then what people read, then who they are and how they find the site. */}
        <TopPagesToday />
        <HelpfulFiles />
        <Panel title="Most-read subjects" note={`Subject page visits · since ${BREAKDOWNS_SINCE}`}>
          <BarList title="Most-read subjects" rows={data.subjects} unit="page visits" limit={5} />
        </Panel>
        <Panel title="Where visits go" note={`Page visits by part of the site · since ${BREAKDOWNS_SINCE}`}>
          <BarList title="Where visits go" rows={data.sections} unit="page visits" limit={5} />
        </Panel>
        <Panel title="Countries" note={`Visitors · since ${COUNTRIES_SINCE}`}>
          <BarList title="Countries" rows={data.countries} unit="visitors" limit={5} />
        </Panel>
        <Panel title="How people find the site" note={`Visitors by source · since ${BREAKDOWNS_SINCE}`}>
          <BarList title="How people find the site" rows={data.sources} unit="visitors" limit={5} />
        </Panel>
        <Panel title="Devices" note={`Visitors · since ${BREAKDOWNS_SINCE}`}>
          <ShareBar rows={data.devices} unit="visitors" />
        </Panel>
        <Panel title="Busiest days of the week" note="Average visitors per weekday">
          <WeekdayChart daily={daily} />
        </Panel>
        <Members />
      </div>

      {/* For sponsors: what's on the site and who it's for */}
      <div className="an-grid an-grid-bottom">
        <Panel title="What’s on the site">
          <dl className="an-library">
            <div><dt><BookOpen size={15} /> Note files</dt><dd>{fmt(library.files)}</dd></div>
            <div><dt><FileStack size={15} /> Past exam papers</dt><dd>{fmt(library.papers)}</dd></div>
            <div><dt>Subjects with notes</dt><dd>{library.subjects}</dd></div>
            <div><dt>Semesters covered</dt><dd>8</dd></div>
            <div><dt>Contributors</dt><dd>{library.contributors}</dd></div>
          </dl>
        </Panel>
        <div className="an-sponsor">
          <span className="section-kicker">Reach PU engineering students</span>
          <h2>Sponsor <em>BECE Vault</em></h2>
          <p>
            BECE Vault is the free notes library used by Pokhara University BE Computer Engineering students across Nepal:
            notes, past papers, syllabus and a CGPA calculator for all 8 semesters. A single, clearly marked sponsor spot
            reaches students right when they study, without pop-ups or clutter.
          </p>
          <div className="an-sponsor-actions">
            <Link to="/sponsor" className="an-sponsor-cta">See sponsor spots and tiers <ArrowRight size={15} /></Link>
            <a className="an-sponsor-mail" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Sponsoring BECE Vault')}`}><Mail size={14} /> {CONTACT_EMAIL}</a>
          </div>
        </div>
      </div>

      <p className="an-footnote">
        About these numbers: visitors are counted once per study session, not per click, and a page visit is every page
        opened. Everything is anonymous, with no names, IP addresses or cookies. Breakdowns by section, subject, device and
        source began on {BREAKDOWNS_SINCE}.
      </p>

      <Verify />
    </>
  );
}

function Tile({ label, value, note, change, spark, big }: { label: string; value: number; note?: string; change?: number | null; spark?: number[]; big?: boolean }) {
  return (
    <div className={`an-tile ${big ? 'an-tile-big' : ''}`}>
      <span className="an-tile-label">{label}</span>
      <strong><CountUp value={value} durationMs={1000} /></strong>
      <span className="an-tile-note">
        {change != null && (
          <span className={`an-change ${change >= 0 ? 'is-up' : 'is-down'}`}>
            {change >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />} {change >= 0 ? '+' : ''}{change}%
          </span>
        )}
        {note}
      </span>
      {spark && spark.length > 1 && <Sparkline values={spark} />}
    </div>
  );
}

/** A tiny trend line with a soft fill (no axis: the tile's number is the reading). */
function Sparkline({ values }: { values: number[] }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${92 - ((v - min) / span) * 84}`);
  return (
    <svg className="an-spark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path className="an-spark-area" d={`M0,100 L${pts.join(' L')} L100,100 Z`} />
      <path className="an-spark-line" d={`M${pts.join(' L')}`} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Panel({ title, note, wide, children }: { title: string; note?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`an-panel ${wide ? 'an-panel-wide' : ''}`}>
      <div className="an-panel-head"><h3>{title}</h3>{note && <span>{note}</span>}</div>
      {children}
    </div>
  );
}

const Empty = () => <p className="an-empty">Collecting data. Check back in a few days.</p>;

/** Ranked horizontal bars, largest first, with the value and share as text (the bar only repeats it). */
function BarList({ rows, unit, limit, title }: { rows: Row[]; unit: string; limit?: number; title?: string }) {
  const [open, setOpen] = useState(false);
  const shown = rows.filter((r) => r.value > 0);
  if (!shown.length) return <Empty />;
  const hidden = limit ? shown.slice(limit).length : 0;
  return (
    <>
      <Bars rows={hidden ? shown.slice(0, limit) : shown} all={shown} unit={unit} />
      {hidden > 0 && (
        <button className="an-bars-more" onClick={() => setOpen(true)} aria-haspopup="dialog">
          + {hidden} more {hidden === 1 ? 'row' : 'rows'}
        </button>
      )}
      {open && (
        <RowsDialog title={title ?? 'All rows'} sub={`${shown.length} rows · ${fmt(shown.reduce((t, r) => t + r.value, 0))} ${unit}`} onClose={() => setOpen(false)}>
          <Bars rows={shown} all={shown} unit={unit} />
        </RowsDialog>
      )}
    </>
  );
}

/** The bars themselves; shares and bar lengths are measured against `all`, so a short list matches the full one. */
function Bars({ rows, all, unit }: { rows: Row[]; all: Row[]; unit: string }) {
  const total = all.reduce((t, r) => t + r.value, 0);
  const max = all[0].value;
  return (
    <ol className="an-bars">
      {rows.map((r, i) => (
        <li key={r.key} title={`${r.label}: ${fmt(r.value)} ${unit} (${pct(r.value, total)}%)`}>
          <span className="an-bar-rank">{i + 1}</span>
          <span className="an-bar-label">{r.icon && <img className="an-bar-flag" src={r.icon} alt="" width={20} height={15} loading="lazy" />}{r.label}</span>
          <span className="an-bar-value">{fmt(r.value)} <small>{pct(r.value, total)}%</small></span>
          <span className="an-bar-track"><span className="an-bar-fill" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} /></span>
        </li>
      ))}
    </ol>
  );
}

/** Every row of one list in a popup ("+ N more rows"). Esc, the close button or a click outside closes it. */
function RowsDialog({ title, sub, onClose, children }: { title: string; sub: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    document.addEventListener('keydown', onKey);
    // Lock the page behind, padded by the scrollbar's width so it doesn't shift sideways.
    const { body } = document;
    const before = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      document.removeEventListener('keydown', onKey);
      body.style.overflow = before.overflow;
      body.style.paddingRight = before.paddingRight;
      prev?.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <div className="an-dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="an-dialog" role="dialog" aria-modal="true" aria-labelledby="an-dialog-title" tabIndex={-1} ref={dialog}>
        <div className="an-dialog-head">
          <div><h3 id="an-dialog-title">{title}</h3><span>{sub}</span></div>
          <button className="an-dialog-close" onClick={onClose} aria-label="Close"><X size={17} /></button>
        </div>
        <div className="an-dialog-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** One bar split into shares (phone / computer / tablet), with a labelled legend: identity never by color alone. */
function ShareBar({ rows, unit }: { rows: Row[]; unit: string }) {
  const total = rows.reduce((t, r) => t + r.value, 0);
  if (!total) return <Empty />;
  // Color follows the device, not its rank.
  const color = (key: string) => `var(--an-cat-${['mobile', 'desktop', 'tablet'].indexOf(key) + 1})`;
  const order = rows.filter((r) => r.value > 0);
  const lead = order[0];
  return (
    <div className="an-share">
      <p className="an-share-lead"><strong>{pct(lead.value, total)}%</strong> of visitors use a {lead.label.toLowerCase()}</p>
      <div className="an-share-bar" role="img" aria-label={order.map((r) => `${r.label} ${pct(r.value, total)}%`).join(', ')}>
        {order.map((r) => <span key={r.key} style={{ width: `${(r.value / total) * 100}%`, background: color(r.key) }} title={`${r.label}: ${fmt(r.value)} ${unit}`} />)}
      </div>
      <ul className="an-legend">
        {order.map((r) => (
          <li key={r.key}><span className="an-swatch" style={{ background: color(r.key) }} />{r.label}<b>{pct(r.value, total)}%</b><small>{fmt(r.value)}</small></li>
        ))}
      </ul>
    </div>
  );
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Average visitors per weekday, in calendar order; the busiest one is named, not colored differently. */
function WeekdayChart({ daily }: { daily: DayCount[] }) {
  // Today isn't over yet, so it would pull its weekday's average down.
  const done = daily.slice(0, -1);
  const avgs = WEEKDAYS.map((_, i) => {
    const days = done.filter((d) => new Date(`${d.date}T00:00:00Z`).getUTCDay() === i);
    return days.length ? sum(days, 'visitors') / days.length : 0;
  });
  if (!avgs.some((v) => v > 0)) return <Empty />;
  const top = niceTop(Math.max(...avgs));
  const best = avgs.indexOf(Math.max(...avgs));
  return (
    <div className="an-week">
      <div className="an-week-cols">
        {avgs.map((v, i) => (
          <div key={WEEKDAYS[i]} className="an-week-col" title={`${WEEKDAYS[i]}: ${fmt(v)} visitors on average`}>
            <span className="an-week-val">{fmt(v)}</span>
            <span className="an-week-bar" style={{ height: `${(v / top) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="an-week-x">{WEEKDAYS.map((d, i) => <span key={d} className={i === best ? 'is-best' : undefined}>{d}</span>)}</div>
      <p className="an-week-note"><strong>{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][best]}</strong> is the busiest day, with about {fmt(avgs[best])} visitors.</p>
    </div>
  );
}

function Gridlines({ top }: { top: number }) {
  return (
    <div className="an-chart-grid" aria-hidden="true">
      {[1, 0.5, 0].map((f) => <span key={f} style={{ bottom: `${f * 100}%` }}><em>{fmt(top * f)}</em></span>)}
    </div>
  );
}

/** Invisible full-height columns over a plot: bigger hover and focus targets than the marks themselves. */
function HoverColumns({ count, onHover, label }: { count: number; onHover: (i: number | null) => void; label: (i: number) => string }) {
  return (
    <div className="an-hover-cols">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} tabIndex={0} aria-label={label(i)} onMouseEnter={() => onHover(i)} onFocus={() => onHover(i)} onBlur={() => onHover(null)} />
      ))}
    </div>
  );
}

const RANGES = [
  { key: 14, label: '14 days' },
  { key: 30, label: '30 days' },
  { key: 0, label: 'All' },
] as const;

/** A daily line for one measure at a time (visitors or page visits: one axis, never two). */
function DailyChart({ daily }: { daily: DayCount[] }) {
  const [metric, setMetric] = useState<'visitors' | 'pageViews'>('visitors');
  const [range, setRange] = useState<number>(30);
  const [hover, setHover] = useState<number | null>(null);
  const days = range ? daily.slice(-range) : daily;
  const values = days.map((d) => d[metric]);
  const top = niceTop(Math.max(1, ...values));
  const peak = values.indexOf(Math.max(...values));
  const metricLabel = metric === 'visitors' ? 'visitors' : 'page visits';
  const total = values.reduce((t, v) => t + v, 0);
  const x = (i: number) => ((i + 0.5) / days.length) * 100;
  const pts = values.map((v, i) => `${x(i)},${100 - (v / top) * 100}`);

  if (!days.length) return null;
  const h = hover !== null ? days[hover] : null;
  return (
    <div className="an-panel an-panel-wide an-chart-panel">
      <div className="an-panel-head an-chart-head">
        <div>
          <h3>Daily {metricLabel}</h3>
          <span>{fmt(total)} {metricLabel} from {dayLabel(days[0].date)} to {dayLabel(days[days.length - 1].date)} · Nepal time · today is still counting</span>
        </div>
        <div className="an-filters">
          <div className="an-seg" role="group" aria-label="Measure">
            <button aria-pressed={metric === 'visitors'} onClick={() => setMetric('visitors')}>Visitors</button>
            <button aria-pressed={metric === 'pageViews'} onClick={() => setMetric('pageViews')}>Page visits</button>
          </div>
          <div className="an-seg" role="group" aria-label="Range">
            {RANGES.map((r) => <button key={r.key} aria-pressed={range === r.key} onClick={() => setRange(r.key)}>{r.label}</button>)}
          </div>
        </div>
      </div>

      <div className="an-plot" onMouseLeave={() => setHover(null)}>
        <Gridlines top={top} />
        {/* A line with a soft fill, like Vercel's; the last stretch is dashed because today isn't over. */}
        <svg className="an-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="an-area" d={`M${x(0)},100 L${pts.join(' L')} L${x(days.length - 1)},100 Z`} />
          <path className="an-line an-line-primary" d={`M${(days.length > 1 ? pts.slice(0, -1) : pts).join(' L')}`} vectorEffect="non-scaling-stroke" />
          {days.length > 1 && <path className="an-line an-line-primary an-line-today" d={`M${pts[pts.length - 2]} L${pts[pts.length - 1]}`} vectorEffect="non-scaling-stroke" />}
        </svg>
        {hover === null && <span className="an-col-peak an-line-peak" style={{ left: `${x(peak)}%`, bottom: `${(values[peak] / top) * 100}%` }}>{fmt(values[peak])}</span>}
        {hover !== null && (
          <>
            <span className="an-crosshair" style={{ left: `${x(hover)}%` }} />
            <span className="an-point" style={{ left: `${x(hover)}%`, bottom: `${(values[hover] / top) * 100}%` }} />
          </>
        )}
        <HoverColumns
          count={days.length}
          onHover={setHover}
          label={(i) => `${dayLabel(days[i].date, { weekday: 'long', day: 'numeric', month: 'long' })}: ${fmt(values[i])} ${metricLabel}`}
        />
        {h && hover !== null && (
          <div className="an-tip" style={{ left: `${x(hover)}%` }} role="status">
            <strong>{dayLabel(h.date, { weekday: 'short', day: 'numeric', month: 'short' })}</strong>
            <span><b>{fmt(h.visitors)}</b> visitors</span>
            <span><b>{fmt(h.pageViews)}</b> page visits</span>
          </div>
        )}
      </div>
      <div className="an-chart-x" aria-hidden="true">
        <span>{dayLabel(days[0].date)}</span>
        {days.length > 2 && <span>{dayLabel(days[Math.floor(days.length / 2)].date)}</span>}
        <span>{dayLabel(days[days.length - 1].date)}</span>
      </div>

      <details className="an-table">
        <summary>Show as table</summary>
        <table>
          <thead><tr><th>Date</th><th className="num">Visitors</th><th className="num">Page visits</th></tr></thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.date}><td>{dayLabel(d.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</td><td className="num">{fmt(d.visitors)}</td><td className="num">{fmt(d.pageViews)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

const REPO = 'https://github.com/adhikari-arpan/BECE-Vault/blob/main/Website/src/content';

/** How anyone (e.g. a sponsor) can check these numbers without trusting this page. */
function Verify() {
  const today = `bece-notes-${nepalToday()}`;
  const raw = [
    { label: 'Total visitors', href: rawCounterUrl('bece-notes', 'visitors') },
    { label: 'Total page visits', href: rawCounterUrl('bece-notes', 'pageviews') },
    { label: 'Today’s visitors', href: rawCounterUrl(today, 'visitors') },
  ];
  return (
    <details className="an-verify" id="verify">
      <summary>
        <ShieldCheck size={16} />
        <span><strong>How to verify these numbers</strong><small>Every number is read live from the counters. Check them yourself.</small></span>
      </summary>
      <div className="an-verify-grid">
        <div className="an-verify-item">
          <Database size={18} />
          <h3>Straight from Google Firebase</h3>
          <p>The counts are stored in a Google Firebase database (<code>{DB_HOST}</code>), not on this site. Open a raw counter and compare it with the number above:</p>
          <ul>{raw.map((r) => <li key={r.label}><a href={r.href} target="_blank" rel="noreferrer">{r.label} <ExternalLink size={12} /></a></li>)}</ul>
        </div>
        <div className="an-verify-item">
          <ShieldCheck size={18} />
          <h3>Counts can only go up by one</h3>
          <p>
            The database’s security rules accept exactly one change from a browser: adding 1. Setting a number, adding
            more than 1, lowering or deleting a count is refused, so counts can’t be inflated from the website.
          </p>
        </div>
        <div className="an-verify-item">
          <Code2 size={18} />
          <h3>Open-source counting</h3>
          <p>The code that counts visits, and the code that reads them for this page, is public on GitHub:</p>
          <ul>
            <li><a href={`${REPO}/visits.ts`} target="_blank" rel="noreferrer">How visits are counted <ExternalLink size={12} /></a></li>
            <li><a href={`${REPO}/analytics.ts`} target="_blank" rel="noreferrer">How this page reads them <ExternalLink size={12} /></a></li>
          </ul>
        </div>
      </div>
      <p className="an-verify-note">
        The site is also measured by Vercel Web Analytics and Google Search Console. Screenshots or read-only access can be
        shared on request: <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('BECE Vault analytics')}`}>{CONTACT_EMAIL}</a>.
      </p>
    </details>
  );
}

/** Copies a short, shareable summary (e.g. to paste into a message to a sponsor). */
function CopySummary({ data, avgDaily }: { data: AnalyticsData; avgDaily: number }) {
  const [copied, setCopied] = useState(false);
  const last30 = sum(data.daily.slice(-30), 'visitors');
  const text = [
    `BECE Vault (${SITE}): free notes library for Pokhara University BE Computer Engineering students`,
    `• ${fmt(data.visitors)} visitors and ${fmt(data.pageViews)} page visits since ${COUNTING_SINCE}`,
    `• ${fmt(last30)} visitors in the last 30 days (about ${fmt(avgDaily)} a day)`,
    `• ${fmt(library.files)} note files, ${fmt(library.papers)} past exam papers, all 8 semesters`,
    `Live numbers: https://${SITE}/analytics`,
  ].join('\n');
  const copy = () => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };
  return <button className="an-btn" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy summary'}</button>;
}

/** Today's most visited pages (Nepal time). Loads on its own: it reads one counter per page. */
function TopPagesToday() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    loadTopPagesToday().then(setRows, () => setRows([]));
  }, []);
  return (
    <Panel title="Most visited pages today" note={`Page visits today, Nepal time · counted since ${PAGES_DAILY_SINCE}`}>
      {rows === null ? (
        <p className="an-empty">Counting today’s visits…</p>
      ) : rows.length ? (
        <BarList title="Most visited pages today" rows={rows} unit="page visits" limit={5} />
      ) : (
        <p className="an-empty">No page visits counted yet today.</p>
      )}
    </Panel>
  );
}

/** Signed-in members (beta): two panels, the numbers and batches, then colleges. Loads on its own. */
function Members() {
  const [data, setData] = useState<MembersData | null | undefined>(undefined);
  useEffect(() => {
    loadMembers().then(setData, () => setData(null));
  }, []);
  const note = `This month · counted since ${MEMBERS_SINCE}`;
  if (data === null) return null;
  return (
    <>
      <Panel title="Signed-in members (beta)" note={`Active members, each counted once a day / month · since ${MEMBERS_SINCE}`}>
        {data === undefined ? <p className="an-empty">Counting members…</p> : (
          <>
            <dl className="an-library an-members">
              <div><dt>Accounts created</dt><dd>{fmt(data.created)}</dd></div>
              <div><dt>Active today</dt><dd>{fmt(data.today)}</dd></div>
              <div><dt>Active this month</dt><dd>{fmt(data.thisMonth)}</dd></div>
            </dl>
            <h4 className="an-subhead">By batch</h4>
            {data.batches.length ? <BarList title="Members by batch" rows={data.batches} unit="members" limit={5} /> : <p className="an-empty">No batches set yet this month.</p>}
          </>
        )}
      </Panel>
      <Panel title="Members by college" note={note}>
        {data === undefined ? <p className="an-empty">Counting members…</p>
          : data.colleges.length ? <BarList title="Members by college" rows={data.colleges} unit="members" limit={5} />
          : <p className="an-empty">No colleges set yet this month.</p>}
        {data && (
          <>
            <h4 className="an-subhead an-subhead-gap">By current semester</h4>
            {data.semesters.length ? <BarList title="Members by semester" rows={data.semesters} unit="members" limit={5} /> : <p className="an-empty">No semesters set yet this month.</p>}
          </>
        )}
      </Panel>
    </>
  );
}

/** "Was this helpful?" votes, best first. Loads on its own, after the rest of the page. */
function HelpfulFiles() {
  const [rows, setRows] = useState<HelpRow[] | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    loadHelpfulness().then(setRows, () => setRows([]));
  }, []);
  const list = (items: HelpRow[]) => (
    <ol className="an-bars an-help">
      {items.map((r, i) => (
        <li key={r.path} title={r.path}>
          <span className="an-bar-rank">{i + 1}</span>
          <span className="an-bar-label">{r.name.replace(/\.[a-z0-9]+$/i, '')} <small>{r.where}</small></span>
          <span className="an-bar-value">👍 {r.up} <small>👎 {r.down}</small></span>
        </li>
      ))}
    </ol>
  );
  return (
    <Panel title="Most helpful files" note="“Was this helpful?” votes on notes and past papers">
      {rows === null ? (
        <p className="an-empty">Counting votes…</p>
      ) : rows.length ? (
        <>
          {list(rows.slice(0, 5))}
          {rows.length > 5 && (
            <button className="an-bars-more" onClick={() => setOpen(true)} aria-haspopup="dialog">
              + {rows.length - 5} more {rows.length - 5 === 1 ? 'row' : 'rows'}
            </button>
          )}
          {open && <RowsDialog title="Most helpful files" sub={`${rows.length} files with votes`} onClose={() => setOpen(false)}>{list(rows)}</RowsDialog>}
        </>
      ) : (
        <p className="an-empty">No votes yet. They'll appear here as students rate files.</p>
      )}
    </Panel>
  );
}

