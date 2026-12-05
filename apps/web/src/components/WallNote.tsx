import { Link } from 'react-router-dom';
import type { WallNote as WallNoteData } from '../lib/types';
import { IconCheck, IconEyeOff, IconPin, IconTrash } from './Icons';
import styles from './WallNote.module.css';

export function WallNote({
  note,
  onApprove,
  onHide,
  onTogglePin,
  onDelete,
}: {
  note: WallNoteData;
  onApprove?: (id: string) => void;
  onHide?: (id: string) => void;
  onTogglePin?: (id: string, pinned: boolean) => void;
  onDelete?: (id: string) => void;
}) {
  return (
    <article
      className={`${styles.note} ${note.status === 'PENDING' ? styles.pending : ''}`}
      style={{
        borderTopColor: note.color ?? 'var(--accent)',
        background: note.color ? `color-mix(in srgb, ${note.color} 10%, var(--surface-2))` : 'var(--surface-2)',
      }}
    >
      {note.pinned && <span className={styles.pinBadge}><IconPin size={12} /> Pinned</span>}
      <p className={styles.body}>{note.body}</p>
      <footer className={styles.foot}>
        <Link to={`/u/${note.author.username}`} className={styles.author}>@{note.author.username}</Link>
        <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {new Date(note.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </span>
      </footer>
      {(note.canModerate || note.canDelete) && (
        <div className={styles.tools}>
          {note.canModerate && note.status === 'PENDING' && onApprove && (
            <button type="button" className={styles.tool} onClick={() => onApprove(note.id)}><IconCheck size={13} /> Approve</button>
          )}
          {note.canModerate && note.status === 'VISIBLE' && onTogglePin && (
            <button type="button" className={styles.tool} onClick={() => onTogglePin(note.id, !note.pinned)}><IconPin size={13} /> {note.pinned ? 'Unpin' : 'Pin'}</button>
          )}
          {note.canModerate && note.status !== 'HIDDEN' && onHide && (
            <button type="button" className={styles.tool} onClick={() => onHide(note.id)}><IconEyeOff size={13} /> Hide</button>
          )}
          {note.canDelete && onDelete && (
            <button type="button" className={`${styles.tool} ${styles.danger}`} onClick={() => onDelete(note.id)} aria-label="Delete"><IconTrash size={13} /></button>
          )}
        </div>
      )}
    </article>
  );
}
