import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { postsApi } from '../api/posts';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorState, Spinner } from '../components/Feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePost } from '../hooks/usePosts';
import { accentFor, formatDate, initials, readingTime } from '../utils/format';
import { NotFoundPage } from './NotFoundPage';

export function PostPage() {
  const { id = '' } = useParams();
  const { data: post, loading, error, retry } = usePost(id);
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useDocumentTitle(post?.title ?? '');

  const closeConfirm = useCallback(() => setConfirmOpen(false), []);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await postsApi.remove(id);
      toast.success('Post deleted');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete the post');
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  if (loading) return <Spinner />;

  if (error) {
    // a malformed id (400) is just as "not found" from the reader's point of view
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      return <NotFoundPage message="This post doesn't exist or has been deleted." />;
    }
    return <ErrorState message={error.message} onRetry={retry} />;
  }

  if (!post) return null;

  const isOwner = user?.id === post.author.id;
  const edited = post.updatedAt !== post.createdAt;

  return (
    <article className="post">
      <Link to="/" className="back-link">
        ← All posts
      </Link>

      <header className="post__header">
        <span className={`eyebrow post__tag accent-${accentFor(post.id)}`}>
          {readingTime(post.content)}
        </span>
        <h1>{post.title}</h1>

        <div className="byline">
          <span className="avatar avatar--lg" aria-hidden="true">
            {initials(post.author.name)}
          </span>
          <div>
            <strong>{post.author.name}</strong>
            <p className="muted">
              <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
              {edited && <> · edited {formatDate(post.updatedAt)}</>}
            </p>
          </div>

          {isOwner && (
            <div className="post__actions">
              <Link to={`/posts/${post.id}/edit`} className="btn btn--sm">
                Edit
              </Link>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={() => setConfirmOpen(true)}
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Rendered as plain text on purpose - no dangerouslySetInnerHTML, so no XSS via post content */}
      <div className="post__content">{post.content}</div>

      <div className="post__end" aria-hidden="true">
        ✦ ✦ ✦
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this post?"
        message={`“${post.title}” will be permanently removed. This can't be undone.`}
        confirmLabel="Delete post"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={closeConfirm}
      />
    </article>
  );
}
