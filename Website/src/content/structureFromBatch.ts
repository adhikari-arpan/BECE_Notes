import { afterProfileLoaded, afterProfileSaved, type Profile } from '@/content/account';
import { deviceStore } from '@/content/consent';
import { setStructure } from '@/content/structure';

/**
 * A signed-in student's batch picks the curriculum order shown in Notes, Past Questions, Syllabus and
 * the CGPA calculator: before 2025 → "Before 2025 batch", 2025 or later → "2025 batch onwards".
 * Applied once per batch (when it's first seen or changed), so switching by hand afterwards sticks.
 */
const APPLIED_KEY = 'bece-notes:structure-batch';

function apply(profile: Profile) {
  if (!profile.batch || deviceStore.get(APPLIED_KEY) === String(profile.batch)) return;
  deviceStore.set(APPLIED_KEY, String(profile.batch));
  setStructure(profile.batch >= 2025 ? '2025' : 'pre2025');
}

afterProfileLoaded(apply);
afterProfileSaved(apply);
