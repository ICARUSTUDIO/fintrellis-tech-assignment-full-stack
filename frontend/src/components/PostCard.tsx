import { Link } from 'react-router-dom';
import type { Post } from '../types';
import { excerpt, formatDate, readingTime } from '../utils/format';

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="post-card card">
      <h2 className="post-card__title">
        <Link to={`/posts/${post.id}`}>{post.title}</Link>
      </h2>
      <p className="post-card__excerpt">{excerpt(post.content)}</p>
      <footer className="post-card__meta">
        <span>{post.author.name}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
        <span aria-hidden="true">·</span>
        <span>{readingTime(post.content)}</span>
      </footer>
    </article>
  );
}
