import { Router } from 'express';
import { ah } from '../../lib/http.js';
import { writeLimiter } from '../../middleware/rateLimit.js';
import * as c from './controller.js';

export const postsRouter = Router();

postsRouter.get('/feed', ah(c.feed));
postsRouter.get('/spaces/:slug/posts', ah(c.listSpacePosts));
postsRouter.post('/spaces/:slug/posts', writeLimiter, ah(c.createSpacePost));
postsRouter.post('/posts', writeLimiter, ah(c.createProfilePost));
postsRouter.get('/posts/:id', ah(c.getPost));
postsRouter.patch('/posts/:id', writeLimiter, ah(c.updatePost));
postsRouter.delete('/posts/:id', ah(c.deletePost));
postsRouter.post('/posts/:id/react', writeLimiter, ah(c.react));
postsRouter.get('/posts/:id/comments', ah(c.listComments));
postsRouter.post('/posts/:id/comments', writeLimiter, ah(c.addComment));
postsRouter.delete('/comments/:id', ah(c.deleteComment));
