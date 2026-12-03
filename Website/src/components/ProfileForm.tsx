import { useState, type FormEvent } from 'react';
import { Check, Save } from 'lucide-react';
import { BATCHES, COLLEGES, saveProfile, type CollegeKey, type Profile } from '@/content/account';
import { semesters } from '@/content/notes';

const COURSE_SEMESTERS = semesters.filter((s) => /^\d+$/.test(s.id));

/** Name, batch and college on /account. A new account sees it first, with a short welcome. */
export function ProfileForm({ profile, onDone }: { profile: Profile; onDone?: () => void }) {
  const [name, setName] = useState(profile.name);
  const [batch, setBatch] = useState(profile.batch ? String(profile.batch) : '');
  const [semester, setSemester] = useState(profile.semester ?? '');
  const [college, setCollege] = useState<string>(profile.college ?? '');
  const [collegeOther, setCollegeOther] = useState(profile.collegeOther ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = !profile.batch && !profile.college;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await saveProfile({ name, batch: batch ? Number(batch) : null, college: (college || null) as CollegeKey | null, collegeOther, semester: semester || null });
      setSaved(true);
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="acc-panel account-profile" onSubmit={(e) => void submit(e)} onChange={() => setSaved(false)}>
      <h3>{isNew ? 'Welcome! Tell us your batch' : 'Your profile'}</h3>
      {isNew && <p>So we know who BECE Vault helps. Only you can see your profile; we count batches and colleges, never names.</p>}
      <label className="account-field">
        <span>Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="name" />
      </label>
      <div className="account-field-row">
        <label className="account-field account-field-batch">
          <span>Batch (year you joined)</span>
          <select value={batch} onChange={(e) => setBatch(e.target.value)}>
            <option value="">Choose…</option>
            {BATCHES.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <label className="account-field">
          <span>College</span>
          <select value={college} onChange={(e) => setCollege(e.target.value)}>
            <option value="">Choose…</option>
            {COLLEGES.map((c) => <option key={c.key} value={c.key}>{c.place ? `${c.name} · ${c.place}` : c.name}</option>)}
          </select>
        </label>
      </div>
      <label className="account-field">
        <span>Current semester <small>(the home page shows its subjects)</small></span>
        <select value={semester} onChange={(e) => setSemester(e.target.value)}>
          <option value="">Choose…</option>
          {COURSE_SEMESTERS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          <option value="done">Graduated</option>
        </select>
      </label>
      {college === 'other' && (
        <label className="account-field">
          <span>Your college’s name</span>
          <input value={collegeOther} onChange={(e) => setCollegeOther(e.target.value)} maxLength={100} placeholder="e.g. Your college, City" />
        </label>
      )}
      <div className="account-actions">
        <button type="submit" className="account-google" disabled={saving}>
          {saved ? <Check size={16} /> : <Save size={16} />} {saving ? 'Saving…' : saved ? 'Saved' : 'Save profile'}
        </button>
        {onDone && !isNew && <button type="button" className="account-secondary" onClick={onDone}>Cancel</button>}
      </div>
      {error && <p className="account-error" role="alert">{error}</p>}
    </form>
  );
}
