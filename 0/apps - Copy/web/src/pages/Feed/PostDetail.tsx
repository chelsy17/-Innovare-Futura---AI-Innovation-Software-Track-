import { useState, type FormEvent } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import type { Comment } from '../../lib/types';
import { PostCard } from '../../components/PostCard';
import { Panel, ErrorPanel } from '../../components/Panel';
import { TextArea } from '../../components/TextField';
import { Button } from '../../components/Button';
import { Skeleton } from '../../components/Skeleton';
import { Avatar } from '../../components/Avatar';
import { IconTrash } from '../../components/Icons';
import styles from './Feed.module.css';

function CommentNode({ comment, postId, onReply }: { comment: Comment; postId: string; onReply: (parentId: string, body: string) => void }) {
  const qc = useQueryClient();
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyBody, setReplyBody] = useState('');

  const delMut = useMutation({
    mutationFn: () => api.posts.deleteComment(comment.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.comments(postId) });
      qc.invalidateQueries({ queryKey: qk.post(postId) });
    },
  });

  return (
    <div className={styles.commentNode}>
      <div className={styles.commentHead}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {comment.author ? (
            <>
              <Avatar src={comment.author.avatarUrl} name={comment.author.displayName} accent={comment.author.accent} size="sm" />
              <Link to={`/u/${comment.author.username}`} style={{ fontWeight: 600, fontSize: 13 }}>{comment.author.displayName}</Link>
            </>
          ) : (
            <span style={{ fontWeight: 600, fontSize: 13 }}>Anonymous Rider</span>
          )}
          <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {new Date(comment.createdAt).toLocaleString()}
          </span>
        </div>
        {comment.canDelete && !comment.deleted && (
          <button type="button" className={styles.delBtn} onClick={() => delMut.mutate()} aria-label="Delete comment">
            <IconTrash size={13} />
          </button>
        )}
      </div>
      <p style={{ fontSize: 14, marginTop: 6 }}>{comment.body}</p>
      {!comment.deleted && (
        <button type="button" className={styles.replyLink} onClick={() => setReplyOpen((o) => !o)}>
          Reply
        </button>
      )}
      {replyOpen && (
        <form
          className={styles.replyForm}
          onSubmit={(e) => {
            e.preventDefault();
            if (!replyBody.trim()) return;
            onReply(comment.id, replyBody.trim());
            setReplyBody('');
            setReplyOpen(false);
          }}
        >
          <input value={replyBody} onChange={(e) => setReplyBody(e.target.value)} placeholder="Write a reply…" className={styles.replyInput} />
          <Button type="submit" variant="accent" size="sm">Reply</Button>
        </form>
      )}
      {comment.replies.length > 0 && (
        <div className={styles.replies}>
          {comment.replies.map((r) => <CommentNode key={r.id} comment={r} postId={postId} onReply={onReply} />)}
        </div>
      )}
    </div>
  );
}

export function PostDetail() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const [body, setBody] = useState('');

  const postQ = useQuery({ queryKey: qk.post(id), queryFn: () => api.posts.get(id) });
  const commentsQ = useQuery({ queryKey: qk.comments(id), queryFn: () => api.posts.comments(id) });

  const addMut = useMutation({
    mutationFn: ({ text, parentId }: { text: string; parentId?: string }) => api.posts.addComment(id, text, { parentId }),
    onSuccess: () => {
      setBody('');
      qc.invalidateQueries({ queryKey: qk.comments(id) });
      qc.invalidateQueries({ queryKey: qk.post(id) });
    },
  });

  if (postQ.isLoading) return <Skeleton height="12rem" />;
  if (postQ.isError || !postQ.data) return <ErrorPanel message={errorMessage(postQ.error)} />;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    addMut.mutate({ text: body.trim() });
  }

  return (
    <div style={{ maxWidth: '46rem', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      <PostCard post={postQ.data} forumStyle={!!postQ.data.space?.forumMode} />
      <Panel>
        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <TextArea label="Add a comment" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Join the thread…" />
          <div><Button type="submit" variant="accent" size="sm" disabled={addMut.isPending || !body.trim()}>Post Comment</Button></div>
        </form>
      </Panel>
      <div className={styles.stack}>
        {(commentsQ.data ?? []).map((c) => (
          <CommentNode key={c.id} comment={c} postId={id} onReply={(parentId, text) => addMut.mutate({ text, parentId })} />
        ))}
      </div>
    </div>
  );
}
