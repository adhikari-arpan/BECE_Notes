import { FileQuestion, FileText, X } from 'lucide-react';
import { Link } from '@/components/Link';
import type { IndexedFile } from '@/content/fileIndex';

/** A short list of files (starred, solved, recent) linking to where each opens; optionally removable. */
export function AccountFileList({ files, onRemove, limit }: { files: IndexedFile[]; onRemove?: (f: IndexedFile) => void; limit?: number }) {
  return (
    <ul className="account-files">
      {(limit ? files.slice(0, limit) : files).map((f) => (
        <li key={f.key}>
          <Link to={f.href} className="account-file">
            {f.kind === 'paper' ? <FileQuestion size={16} /> : <FileText size={16} />}
            <span className="account-file-text"><strong>{f.title}</strong><small>{f.where}</small></span>
          </Link>
          {onRemove && <button type="button" onClick={() => onRemove(f)} aria-label={`Remove ${f.title}`} title="Remove"><X size={15} /></button>}
        </li>
      ))}
    </ul>
  );
}
