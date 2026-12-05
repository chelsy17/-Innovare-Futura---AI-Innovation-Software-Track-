import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, qk } from '../lib/api';
import type { Post, ReactionKind } from '../lib/types';
import { useToast } from '../app/ToastContext';
import { Avatar } from './Avatar';
import { RouteBullet } from './RouteBullet';
import { IconArrowDown, IconArrowUp, IconCalendar, IconFlag, IconHeart, IconMessage, IconTrash } from './Icons';
import styles from './PostCard.module.css';

export function PostCard({ post, forumStyle = false }: { post: Post; forumStyle?: boolean }) {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  const reactMut = useMutation({
    mutationFn: (kind: ReactionKind) => api.posts.react(post.id, kind),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['feed'] });
      if (post.space) qc.invalidateQueries({ queryKey: qk.spacePosts(post.space.slug) });
      qc.invalidateQueries({ queryKey: qk.post(post.id) });
    },
  });

  const deleteMut = useMutation({
    mutationFn: () => api.posts.remove(post.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['feed'] });
      if (post.space) qc.invalidateQueries({ queryKey: qk.spacePosts(post.space.slug) });
      pushToast({ kind: 'info', message: 'Post deleted.' });
    },
  });

  const has = (k: ReactionKind) => post.myReactions.includes(k);

  return (
    <article className={`${styles.card} ${forumStyle ? styles.forumCard : ''}`}>
      {/* Reddit-style vote rail when in Forum mode */}
      {forumStyle && (
        <div className={styles.voteRail}>
          <button
            type="button"
            className={`${styles.voteBtn} ${has('UP') ? styles.upActive : ''}`}
            onClick={() => reactMut.mutate('UP')}
            aria-label="Upvote"
          >
            <IconArrowUp size={16} />
          </button>
          <span className={`mono ${styles.score}`}>{post.counts.score}</span>
          <button
            type="button"
            className={`${styles.voteBtn} ${has('DOWN') ? styles.downActive : ''}`}
            onClick={() => reactMut.mutate('DOWN')}
            aria-label="Downvote"
          >
            <IconArrowDown size={16} />
          </button>
        </div>
      )}

      <div className={styles.main}>
        <header className={styles.head}>
          <div className={styles.authorBox}>
            {post.postedAsSpace && post.space ? (
              <Avatar src={post.space.avatarUrl} name={post.space.name} accent={post.space.accent} size="sm" />
            ) : post.author ? (
              <Avatar src={post.author.avatarUrl} name={post.author.displayName} accent={post.author.accent} size="sm" />
            ) : (
              <Avatar name="?" accent="#8B8E91" size="sm" />
            )}
            <div>
              <div className={styles.authorLine}>
                {post.postedAsSpace && post.space ? (
                  <Link to={`/s/${post.space.slug}`} className={styles.authorName}>{post.space.name}</Link>
                ) : post.author ? (
                  <Link to={`/u/${post.author.username}`} className={styles.authorName}>{post.author.displayName}</Link>
                ) : (
                  <span className={styles.authorName}>Anonymous Rider</span>
                )}
                {post.author?.campus && <RouteBullet campus={post.author.campus} size="sm" />}
                {post.space && !post.postedAsSpace && (
                  <Link to={`/s/${post.space.slug}`} className={styles.spaceTag}>
                    in {post.space.name}
                  </Link>
                )}
              </div>
              <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {new Date(post.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                {post.isAnonymous && post.author ? ` · visible to mods: @${post.author.username}` : ''}
              </div>
            </div>
          </div>

          <div className={styles.headRight}>
            {post.canDelete && (
              <button type="button" className={styles.iconBtn} onClick={() => deleteMut.mutate()} aria-label="Delete post">
                <IconTrash size={15} />
              </button>
            )}
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => pushToast({ kind: 'info', message: 'Report queued for station moderators.' })}
              aria-label="Report post"
              title="Report"
            >
              <IconFlag size={15} />
            </button>
          </div>
        </header>

        {/* Special Post Type Banners */}
        {post.type === 'LOST_FOUND' && post.meta.lostFound && (
          <div className={`${styles.banner} ${post.meta.lostFound.status === 'FOUND' ? styles.found : styles.lost}`}>
            <strong>{post.meta.lostFound.status}</strong>
            {post.meta.lostFound.location && <span> · {post.meta.lostFound.location}</span>}
          </div>
        )}

        {post.type === 'SCHOLARSHIP' && post.meta.scholarship && (
          <div className={styles.scholarshipBanner}>
            <span><strong>SCHOLARSHIP</strong> {post.meta.scholarship.amount ? `· ${post.meta.scholarship.amount}` : ''}</span>
            {post.meta.scholarship.deadline && <span className="mono">Due {post.meta.scholarship.deadline}</span>}
          </div>
        )}

        <p className={styles.body}>{post.body}</p>

        {post.media.length > 0 && (
          <div className={`${styles.media} ${post.media.length > 1 ? styles.mediaGrid : ''}`}>
            {post.media.map((m) => <img key={m.url} src={m.url} alt="" className={styles.img} />)}
          </div>
        )}

        {post.type === 'EVENT_SHARE' && post.event && (
          <Link to={`/events/${post.event.id}`} className={styles.eventEmbed}>
            <IconCalendar size={18} />
            <div>
              <div className="sign" style={{ fontSize: 14 }}>{post.event.title}</div>
              <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {new Date(post.event.startsAt).toLocaleString()} {post.event.location ? `· ${post.event.location}` : ''}
              </div>
            </div>
          </Link>
        )}

        <footer className={styles.actions}>
          <button type="button" className={`${styles.act} ${has('LIKE') ? styles.likeActive : ''}`} onClick={() => reactMut.mutate('LIKE')}>
            <IconHeart size={15} /> <span className="mono">{post.counts.likes}</span>
          </button>
          {!forumStyle && (
            <>
              <button type="button" className={`${styles.act} ${has('UP') ? styles.upActive : ''}`} onClick={() => reactMut.mutate('UP')}>
                <IconArrowUp size={15} /> <span className="mono">{post.counts.score}</span>
              </button>
              <button type="button" className={`${styles.act} ${has('DOWN') ? styles.downActive : ''}`} onClick={() => reactMut.mutate('DOWN')} aria-label="Downvote">
                <IconArrowDown size={15} />
              </button>
            </>
          )}
          <Link to={`/posts/${post.id}`} className={styles.act}>
            <IconMessage size={15} /> <span className="mono">{post.counts.comments}</span> Comments
          </Link>
        </footer>
      </div>
    </article>
  );
}
