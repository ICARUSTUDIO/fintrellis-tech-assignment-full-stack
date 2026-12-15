import type { Request, Response } from 'express';
import { parseOrThrow, requireUser } from '../../lib/request.js';
import {
  createPostSchema,
  listPostsQuerySchema,
  postIdSchema,
  updatePostSchema,
} from './post.schemas.js';
import type { PostService } from './post.service.js';

export class PostController {
  constructor(private readonly service: PostService) {}

  list = async (req: Request, res: Response) => {
    const query = parseOrThrow(listPostsQuerySchema, req.query);
    res.json(await this.service.list(query));
  };

  getById = async (req: Request, res: Response) => {
    const { id } = parseOrThrow(postIdSchema, req.params);
    res.json(await this.service.getById(id));
  };

  create = async (req: Request, res: Response) => {
    const user = requireUser(req);
    const input = parseOrThrow(createPostSchema, req.body);
    const post = await this.service.create(input, user.id);
    res.status(201).location(`/api/posts/${post.id}`).json(post);
  };

  update = async (req: Request, res: Response) => {
    const user = requireUser(req);
    const { id } = parseOrThrow(postIdSchema, req.params);
    const input = parseOrThrow(updatePostSchema, req.body);
    res.json(await this.service.update(id, input, user.id));
  };

  delete = async (req: Request, res: Response) => {
    const user = requireUser(req);
    const { id } = parseOrThrow(postIdSchema, req.params);
    await this.service.delete(id, user.id);
    res.status(204).end();
  };
}
