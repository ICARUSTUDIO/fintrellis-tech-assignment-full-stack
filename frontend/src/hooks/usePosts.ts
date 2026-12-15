import { useCallback, useEffect, useState } from 'react';
import { postsApi, type ListParams } from '../api/posts';
import type { Post, PostList } from '../types';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

function useAsync<T>(load: () => Promise<T>) {
  const [state, setState] = useState<AsyncState<T>>({ data: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // ignore responses that come back after params changed / component unmounted
    let stale = false;
    setState((s) => ({ ...s, loading: true, error: null }));

    load()
      .then((data) => !stale && setState({ data, loading: false, error: null }))
      .catch((error: Error) => !stale && setState({ data: null, loading: false, error }));

    return () => {
      stale = true;
    };
  }, [load, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}

export function usePosts({ page, limit, search }: ListParams) {
  const load = useCallback(() => postsApi.list({ page, limit, search }), [page, limit, search]);
  return useAsync<PostList>(load);
}

export function usePost(id: string) {
  const load = useCallback(() => postsApi.get(id), [id]);
  return useAsync<Post>(load);
}
