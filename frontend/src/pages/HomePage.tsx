import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, Spinner } from '../components/Feedback';
import { Pagination } from '../components/Pagination';
import { PostCard } from '../components/PostCard';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePosts } from '../hooks/usePosts';

const PAGE_SIZE = 9;

export function HomePage() {
  useDocumentTitle('');
  const { user } = useAuth();

  // page + search live in the URL so the back button and shared links just work
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const query = searchParams.get('q') ?? '';

  const [searchInput, setSearchInput] = useState(query);
  const debouncedSearch = useDebounce(searchInput.trim(), 350);

  useEffect(() => {
    if (debouncedSearch === query) return;
    setSearchParams(debouncedSearch ? { q: debouncedSearch } : {}, { replace: true });
  }, [debouncedSearch, query, setSearchParams]);

  const { data, loading, error, retry } = usePosts({
    page,
    limit: PAGE_SIZE,
    search: query || undefined,
  });

  const goToPage = (next: number) => {
    const params: Record<string, string> = { page: String(next) };
    if (query) params.q = query;
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Latest posts</h1>
          {data && (
            <p className="muted">
              {data.meta.total} {data.meta.total === 1 ? 'post' : 'posts'}
              {query && <> matching “{query}”</>}
            </p>
          )}
        </div>
        <input
          type="search"
          className="search"
          placeholder="Search posts…"
          aria-label="Search posts"
          value={searchInput}
          maxLength={100}
          onChange={(e) => setSearchInput(e.target.value)}
        />
      </div>

      {loading && !data && <Spinner />}

      {error && <ErrorState message={error.message} onRetry={retry} />}

      {data && data.data.length === 0 && (
        <EmptyState title={query ? 'No posts match your search' : 'No posts yet'}>
          {!query &&
            (user ? (
              <Link to="/posts/new" className="btn btn--primary">
                Write the first one
              </Link>
            ) : (
              <p className="muted">
                <Link to="/register">Create an account</Link> to start writing.
              </p>
            ))}
        </EmptyState>
      )}

      {data && data.data.length > 0 && (
        <>
          <div className={`post-grid${loading ? ' is-loading' : ''}`}>
            {data.data.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
          <Pagination page={page} totalPages={data.meta.totalPages} onChange={goToPage} />
        </>
      )}
    </section>
  );
}
