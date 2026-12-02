import { z } from 'zod';

export const productIdSchema = z.object({
  id: z.coerce.number().int().positive().max(2147483647),
}).strict();

export const productSchema = z.object({
  name: z.string().trim().min(3).max(100),
  sku: z.string().trim().min(3).max(30),
  category: z.string().trim().min(2).max(50),
  price: z.number().int().min(0),
  stock: z.number().int().min(0),
  description: z.string().max(500).optional(),
}).strict();
