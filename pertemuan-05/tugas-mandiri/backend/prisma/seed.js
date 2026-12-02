import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL belum diatur; periksa konfigurasi database sebelum menjalankan seed.');
}

const databaseUrl = new URL(process.env.DATABASE_URL);
if (databaseUrl.protocol !== 'mysql:' || !databaseUrl.pathname.slice(1)) {
  throw new Error('DATABASE_URL harus menunjuk ke database MySQL bernama; periksa target seed.');
}

const prisma = new PrismaClient();

const users = [
  { name: 'Admin Demo', email: 'admin@example.test', password: 'Admin123!' },
  { name: 'Mahasiswa Demo', email: 'mahasiswa@example.test', password: 'Mhs12345!' },
];

const products = [
  { name: 'Keyboard Mekanis', sku: 'KBD-001', category: 'Aksesori', price: 450000, stock: 12, description: 'Keyboard untuk kebutuhan laboratorium.' },
  { name: 'Mouse Optik', sku: 'MSE-001', category: 'Aksesori', price: 125000, stock: 25, description: 'Mouse berkabel untuk penggunaan umum.' },
  { name: 'Kabel USB-C', sku: 'CBL-001', category: 'Kabel', price: 75000, stock: 40, description: 'Kabel pengisian daya sepanjang satu meter.' },
];

try {
  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: {
        name: user.name,
        email: user.email,
        passwordHash: await bcrypt.hash(user.password, 10),
        role: user.email === 'admin@example.test' ? 'ADMIN' : 'MAHASISWA',
      },
    });
  }

  for (const product of products) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {},
      create: product,
    });
  }
} finally {
  await prisma.$disconnect();
}
