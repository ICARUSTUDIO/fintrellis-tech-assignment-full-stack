export interface Post {
  id: string;
  title: string;
  content: string;
  author: {
    id: string;
    name: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface NewPost {
  title: string;
  content: string;
  authorId: string;
}

export interface PostChanges {
  title: string;
  content: string;
}

export interface ListPostsQuery {
  page: number;
  limit: number;
  search?: string;
}

export interface Paginated<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
