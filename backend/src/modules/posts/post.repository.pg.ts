import { randomUUID } from 'node:crypto';
import type { Queryable } from '../../db/pool.js';
import type { PostRepository } from './post.repository.js';
import type { ListPostsQuery, NewPost, Post, PostChanges } from './post.types.js';

interface PostRow {
  id: string;
  title: string;
  content: string;
  author_id: string;
  author_name: string;
  created_at: Date;
  updated_at: Date;
}

const SELECT_POST = `
  SELECT p.id, p.title, p.content, p.author_id, u.name AS author_name,
         p.created_at, p.updated_at
  FROM posts p
  JOIN users u ON u.id = p.author_id
`;

function toPost(row: PostRow): Post {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    author: { id: row.author_id, name: row.author_name },
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

// Escape LIKE wildcards so searching for "50%" doesn't match everything
function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export class PgPostRepository implements PostRepository {
  constructor(private readonly db: Queryable) {}

  async findMany({ page, limit, search }: ListPostsQuery) {
    const params: unknown[] = [];
    let where = '';

    if (search) {
      params.push(likePattern(search));
      where = 'WHERE p.title ILIKE $1 OR p.content ILIKE $1';
    }

    const countResult = await this.db.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM posts p ${where}`,
      params,
    );

    const offset = (page - 1) * limit;
    const { rows } = await this.db.query<PostRow>(
      `${SELECT_POST} ${where}
       ORDER BY p.created_at DESC, p.id
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );

    return { items: rows.map(toPost), total: Number(countResult.rows[0]?.count ?? 0) };
  }

  async findById(id: string) {
    const { rows } = await this.db.query<PostRow>(`${SELECT_POST} WHERE p.id = $1`, [id]);
    return rows[0] ? toPost(rows[0]) : null;
  }

  async create({ title, content, authorId }: NewPost) {
    const id = randomUUID();
    await this.db.query(
      'INSERT INTO posts (id, title, content, author_id) VALUES ($1, $2, $3, $4)',
      [id, title, content, authorId],
    );
    const created = await this.findById(id);
    if (!created) throw new Error(`Post ${id} missing right after insert`);
    return created;
  }

  async update(id: string, { title, content }: PostChanges) {
    const { rowCount } = await this.db.query(
      'UPDATE posts SET title = $2, content = $3, updated_at = NOW() WHERE id = $1',
      [id, title, content],
    );
    return rowCount ? this.findById(id) : null;
  }

  async delete(id: string) {
    const { rowCount } = await this.db.query('DELETE FROM posts WHERE id = $1', [id]);
    return (rowCount ?? 0) > 0;
  }
}
