import { Star } from 'lucide-react';
import { AccountFileList } from '@/components/AccountFileList';
import { MAX_STARRED_FILES } from '@/components/FileStarButton';
import { toggleMark, type Profile } from '@/content/account';
import { markedFiles } from '@/content/fileIndex';

/** /account: starred notes and past papers, each removable. */
export function StarredFiles({ profile }: { profile: Profile }) {
  const files = markedFiles(profile.starredFiles);
  return (
    <div className="account-card">
      <h3><Star size={17} /> Starred files</h3>
      {files.length ? (
        <AccountFileList files={files} onRemove={(f) => void toggleMark('starredFiles', f.key, MAX_STARRED_FILES)} />
      ) : (
        <p>None yet. Open a note or past paper and press the ☆ beside it.</p>
      )}
    </div>
  );
}
