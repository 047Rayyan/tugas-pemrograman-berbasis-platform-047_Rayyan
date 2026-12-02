import { Router } from 'express';
import { requireAuth, requireRole } from '../auth.js';
import { validate } from '../middleware/validate.js';
import { createProductController } from './product.controller.js';
import { productIdSchema, productSchema } from './product.validation.js';

export function createProductRouter(db, secret) {
  const router = Router();
  const controller = createProductController(db);
  const auth = requireAuth(db, secret);
  const admin = requireRole('ADMIN');

  router.get('/', controller.list);
  router.get('/:id', validate(productIdSchema, 'params'), controller.get);
  router.post('/', auth, admin, validate(productSchema), controller.create);
  router.put(
    '/:id',
    auth,
    admin,
    (req, res, next) => {
      try {
        req.validatedParams = productIdSchema.parse(req.params);
        return next();
      } catch (error) {
        return next(error);
      }
    },
    validate(productSchema),
    controller.update,
  );
  router.delete('/:id', auth, admin, validate(productIdSchema, 'params'), controller.remove);

  return router;
}
