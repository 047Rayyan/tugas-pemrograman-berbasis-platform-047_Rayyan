import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app.js';

const secret = process.env.JWT_SECRET;
const db = new PrismaClient();
const app = createApp({
  db,
  secret,
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
});
const port = Number(process.env.PORT || 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT harus berupa integer antara 1 dan 65535.');
}

await db.$connect();
const server = app.listen(port, () => {
  console.log(`Product Inventory API berjalan pada http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await db.$disconnect();
      process.exit(0);
    });
  });
}
