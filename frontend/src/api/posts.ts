import type { Post, PostInput, PostList } from '../types';
import { request } from './client';

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
}

export const postsApi = {
  list({ page = 1, limit = 9, search }: ListParams = {}) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set('search', search);
    return request<PostList>(`/posts?${params}`);
  },

  get(id: string) {
    return request<Post>(`/posts/${encodeURIComponent(id)}`);
  },

  create(input: PostInput) {
    return request<Post>('/posts', { method: 'POST', body: JSON.stringify(input) });
  },

  update(id: string, input: PostInput) {
    return request<Post>(`/posts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  remove(id: string) {
    return request<void>(`/posts/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
