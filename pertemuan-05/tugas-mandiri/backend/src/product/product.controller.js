import { asyncRoute, HttpError } from '../errors.js';
import { createProductService } from './product.service.js';

export function createProductController(db) {
  const products = createProductService(db);

  return {
    list: asyncRoute(async (req, res) => {
      const data = await products.list();
      return res.json({ data });
    }),

    get: asyncRoute(async (req, res) => {
      const data = await products.findById(req.validated.id);
      if (!data) throw new HttpError(404, 'Produk tidak ditemukan');
      return res.json({ data });
    }),

    create: asyncRoute(async (req, res) => {
      const data = await products.create(req.validated);
      return res.status(201).json({ data });
    }),

    update: asyncRoute(async (req, res) => {
      const data = await products.update(req.validatedParams.id, req.validated);
      return res.json({ data });
    }),

    remove: asyncRoute(async (req, res) => {
      await products.remove(req.validated.id);
      return res.status(204).end();
    }),
  };
}
