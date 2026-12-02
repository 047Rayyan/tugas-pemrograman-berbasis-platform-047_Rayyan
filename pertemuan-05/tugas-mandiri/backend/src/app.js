import cors from 'cors';
import express from 'express';
import { Router } from 'express';
import { createAuthController, requireAuth } from './auth.js';
import { errorHandler } from './errors.js';
import { createProductRouter } from './product/product.routes.js';

export function createApp({ db, secret, origin = 'http://localhost:5173' }) {
  if (!secret || secret.length < 32 || secret.startsWith('GANTI_')) {
    throw new Error('JWT_SECRET harus berupa nilai acak minimal 32 karakter.');
  }

  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin }));
  app.use(express.json({ limit: '16kb' }));

  const api = Router();
  const authController = createAuthController(db, secret);
  api.post('/auth/register', authController.register);
  api.post('/auth/login', authController.login);
  api.get('/auth/me', requireAuth(db, secret), (req, res) => res.json({ data: req.user }));
  api.use('/products', createProductRouter(db, secret));

  app.use('/api/v1', api);
  app.use((req, res) => res.status(404).json({ message: 'Route tidak ditemukan' }));
  app.use(errorHandler);
  return app;
}
