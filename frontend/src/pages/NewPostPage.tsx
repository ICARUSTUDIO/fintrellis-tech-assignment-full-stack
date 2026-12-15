import { useNavigate } from 'react-router-dom';
import { postsApi } from '../api/posts';
import { PostForm } from '../components/PostForm';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { PostInput } from '../types';

export function NewPostPage() {
  useDocumentTitle('New post');
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (values: PostInput) => {
    const post = await postsApi.create(values);
    toast.success('Post published');
    navigate(`/posts/${post.id}`);
  };

  return (
    <section className="narrow">
      <h1>New post</h1>
      <PostForm submitLabel="Publish" onSubmit={handleSubmit} onCancel={() => navigate(-1)} />
    </section>
  );
}
