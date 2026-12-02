import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { asyncRoute, HttpError } from './errors.js';

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(191),
  password: z.string().min(8).max(72),
}).strict();

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export function createAuthController(db, secret) {
  return {
    register: asyncRoute(async (req, res) => {
      const input = credentialsSchema.extend({
        name: z.string().trim().min(2).max(100),
      }).strict().parse(req.body);

      const user = await db.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash: await bcrypt.hash(input.password, 10),
          role: 'MAHASISWA',
        },
      });

      return res.status(201).json({ data: publicUser(user) });
    }),

    login: asyncRoute(async (req, res) => {
      const input = credentialsSchema.parse(req.body);
      const user = await db.user.findUnique({ where: { email: input.email } });
      if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
        throw new HttpError(401, 'Email atau password salah');
      }

      const token = jwt.sign({}, secret, {
        subject: String(user.id),
        expiresIn: '1h',
        algorithm: 'HS256',
      });
      return res.json({ data: { token, user: publicUser(user) } });
    }),
  };
}

export function requireAuth(db, secret) {
  return asyncRoute(async (req, res, next) => {
    const authorization = req.get('authorization');
    const match = authorization && authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) throw new HttpError(401, 'Token autentikasi diperlukan');

    let claims;
    try {
      claims = jwt.verify(match[1], secret, { algorithms: ['HS256'] });
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
        throw new HttpError(401, 'Token autentikasi tidak valid atau kedaluwarsa');
      }
      throw error;
    }

    const userId = Number(claims.sub);
    if (!Number.isSafeInteger(userId) || userId < 1) {
      throw new HttpError(401, 'Token autentikasi tidak valid');
    }

    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) throw new HttpError(401, 'Pengguna pada token tidak ditemukan');
    req.user = publicUser(user);
    return next();
  });
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return next(new HttpError(403, 'Akses ditolak'));
    }
    return next();
  };
}
