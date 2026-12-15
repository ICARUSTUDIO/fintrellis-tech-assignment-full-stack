import { Router, type RequestHandler } from 'express';
import type { PostController } from './post.controller.js';

export function postRouter(controller: PostController, authenticate: RequestHandler): Router {
  const router = Router();

  // Reading is public, writing needs a logged-in user
  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', authenticate, controller.create);
  router.put('/:id', authenticate, controller.update);
  router.delete('/:id', authenticate, controller.delete);

  return router;
}
