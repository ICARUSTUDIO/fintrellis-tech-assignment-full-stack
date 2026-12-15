import { Link } from 'react-router-dom';
import type { Post } from '../types';
import { accentFor, excerpt, formatDate, initials, readingTime } from '../utils/format';

interface PostCardProps {
  post: Post;
  featured?: boolean;
}

export function PostCard({ post, featured = false }: PostCardProps) {
  const accent = `accent-${accentFor(post.id)}`;

  return (
    <article className={`post-card card ${accent}${featured ? ' post-card--featured' : ''}`}>
      <div className="post-card__band">
        <span>{featured ? 'Latest story' : readingTime(post.content)}</span>
        {!featured && <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>}
      </div>

      <div className="post-card__body">
        <h2 className="post-card__title">
          <Link to={`/posts/${post.id}`}>{post.title}</Link>
        </h2>
        <p className="post-card__excerpt">{excerpt(post.content, featured ? 260 : 150)}</p>
        <footer className="post-card__meta">
          <span className="avatar" aria-hidden="true">
            {initials(post.author.name)}
          </span>
          <span>
            <strong>{post.author.name}</strong>
            {featured && (
              <span className="muted">
                <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time> ·{' '}
                {readingTime(post.content)}
              </span>
            )}
          </span>
        </footer>
      </div>
    </article>
  );
}
