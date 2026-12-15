export interface Post {
  id: string;
  title: string;
  content: string;
  author: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

export interface PostInput {
  title: string;
  content: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PostList {
  data: Post[];
  meta: PageMeta;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export type FieldErrors = Partial<Record<string, string>>;
