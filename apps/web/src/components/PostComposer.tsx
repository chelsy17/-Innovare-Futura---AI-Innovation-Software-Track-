import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../lib/api';
import type { MediaItem, PostType } from '../lib/types';
import { useToast } from '../app/ToastContext';
import { Panel, ErrorPanel } from './Panel';
import { TextArea, TextField } from './TextField';
import { Button } from './Button';
import { ImageUpload } from './ImageUpload';
import styles from './PostComposer.module.css';

export function PostComposer({
  spaceSlug,
  allowAnonymous = false,
  placeholder = 'Broadcast a signal to your campus orbit…',
}: {
  spaceSlug?: string;
  allowAnonymous?: boolean;
  placeholder?: string;
}) {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  const [body, setBody] = useState('');
  const [type, setType] = useState<PostType>('POST');
  const [lfStatus, setLfStatus] = useState<'LOST' | 'FOUND'>('LOST');
  const [lfLocation, setLfLocation] = useState('');
  const [schAmount, setSchAmount] = useState('');
  const [schDeadline, setSchDeadline] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [media, setMedia] = useState<MediaItem[]>([]);

  const mut = useMutation({
    mutationFn: () => {
      const payload = {
        body: body.trim(),
        type,
        media,
        isAnonymous: allowAnonymous ? isAnonymous : false,
        meta:
          type === 'LOST_FOUND'
            ? { lostFound: { status: lfStatus, location: lfLocation.trim() || undefined } }
            : type === 'SCHOLARSHIP'
              ? { scholarship: { amount: schAmount.trim() || undefined, deadline: schDeadline.trim() || undefined } }
              : {},
      };
      return spaceSlug ? api.spaces.createPost(spaceSlug, payload) : api.posts.createProfilePost(payload);
    },
    onSuccess: () => {
      setBody('');
      setMedia([]);
      setType('POST');
      qc.invalidateQueries({ queryKey: ['feed'] });
      if (spaceSlug) qc.invalidateQueries({ queryKey: qk.spacePosts(spaceSlug) });
      pushToast({ kind: 'info', message: 'Post published to orbit!' });
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    mut.mutate();
  }

  return (
    <Panel>
      <form className={styles.form} onSubmit={onSubmit}>
        <div className={styles.typeRow}>
          {(['POST', 'LOST_FOUND', 'SCHOLARSHIP'] as PostType[]).map((t) => (
            <button
              key={t}
              type="button"
              className={`${styles.typeBtn} ${type === t ? styles.typeActive : ''}`}
              onClick={() => setType(t)}
            >
              {t === 'POST' ? 'Post' : t === 'LOST_FOUND' ? 'Lost & Found' : 'Scholarship'}
            </button>
          ))}
        </div>

        <TextArea
          label="Create Post"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={500}
          currentLength={body.length}
          placeholder={placeholder}
        />

        {type === 'LOST_FOUND' && (
          <div className={styles.extra}>
            <select value={lfStatus} onChange={(e) => setLfStatus(e.target.value as 'LOST' | 'FOUND')} className={styles.select}>
              <option value="LOST">LOST ITEM</option>
              <option value="FOUND">FOUND ITEM</option>
            </select>
            <TextField label="Location" value={lfLocation} onChange={(e) => setLfLocation(e.target.value)} placeholder="e.g. Hunter North 7th floor" />
          </div>
        )}

        {type === 'SCHOLARSHIP' && (
          <div className={styles.extra}>
            <TextField label="Amount" value={schAmount} onChange={(e) => setSchAmount(e.target.value)} placeholder="$2,500" />
            <TextField label="Deadline" type="date" value={schDeadline} onChange={(e) => setSchDeadline(e.target.value)} />
          </div>
        )}

        {media.length > 0 && (
          <div className={styles.thumbs}>
            {media.map((m) => (
              <img key={m.url} src={m.url} alt="" className={styles.thumb} />
            ))}
          </div>
        )}

        {mut.isError && <ErrorPanel message={errorMessage(mut.error)} />}

        <div className={styles.bar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {media.length < 4 && (
              <ImageUpload onUploaded={(img) => setMedia((prev) => [...prev, img])} />
            )}
            {allowAnonymous && (
              <label className={styles.anonCheck}>
                <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} />
                <span>Post anonymously</span>
              </label>
            )}
          </div>
          <Button type="submit" variant="accent" disabled={mut.isPending || !body.trim()}>
            {mut.isPending ? 'Posting…' : 'Launch Post'}
          </Button>
        </div>
      </form>
    </Panel>
  );
}
