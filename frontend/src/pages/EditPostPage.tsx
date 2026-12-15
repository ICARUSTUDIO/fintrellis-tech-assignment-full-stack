import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { postsApi } from '../api/posts';
import { EmptyState, ErrorState, Spinner } from '../components/Feedback';
import { PostForm } from '../components/PostForm';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePost } from '../hooks/usePosts';
import type { PostInput } from '../types';
import { NotFoundPage } from './NotFoundPage';

export function EditPostPage() {
  useDocumentTitle('Edit post');
  const { id = '' } = useParams();
  const { data: post, loading, error, retry } = usePost(id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  if (loading) return <Spinner />;

  if (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      return <NotFoundPage message="This post doesn't exist or has been deleted." />;
    }
    return <ErrorState message={error.message} onRetry={retry} />;
  }

  if (!post) return null;

  // The API enforces this too, this just avoids showing a form that can't be saved
  if (post.author.id !== user?.id) {
    return (
      <EmptyState title="You can't edit this post">
        <p className="muted">Only the author of a post can change it.</p>
        <Link to={`/posts/${post.id}`} className="btn btn--ghost">
          Back to post
        </Link>
      </EmptyState>
    );
  }

  const handleSubmit = async (values: PostInput) => {
    await postsApi.update(post.id, values);
    toast.success('Changes saved');
    navigate(`/posts/${post.id}`);
  };

  return (
    <section className="narrow form-page">
      <h1>Edit post</h1>
      <p className="muted">Update your post. Changes go live as soon as you save.</p>
      <PostForm
        initialValues={{ title: post.title, content: post.content }}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/posts/${post.id}`)}
      />
    </section>
  );
}
