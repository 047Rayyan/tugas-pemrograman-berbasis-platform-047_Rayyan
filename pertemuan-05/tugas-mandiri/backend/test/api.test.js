import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';

const secret = 'test-secret-value-that-is-at-least-thirty-two-characters';
let server;
let baseUrl;

function prismaError(code) {
  return Object.assign(new Error('simulated Prisma error'), { code });
}

async function createFakeDatabase() {
  const admin = {
    id: 1,
    name: 'Admin Test',
    email: 'admin@example.test',
    passwordHash: await bcrypt.hash('Admin123!', 4),
    role: 'ADMIN',
  };
  const student = {
    id: 2,
    name: 'Mahasiswa Test',
    email: 'mahasiswa@example.test',
    passwordHash: await bcrypt.hash('Mhs12345!', 4),
    role: 'MAHASISWA',
  };
  const users = [admin, student];
  const products = new Map();
  let nextProductId = 1;
  let nextUserId = 3;

  return {
    user: {
      async findUnique({ where }) {
        return users.find((user) => (
          where.id !== undefined ? user.id === where.id : user.email === where.email
        )) || null;
      },
      async create({ data }) {
        if (users.some((user) => user.email === data.email)) throw prismaError('P2002');
        const user = { id: nextUserId++, ...data, createdAt: new Date(), updatedAt: new Date() };
        users.push(user);
        return user;
      },
    },
    product: {
      async findMany() {
        return [...products.values()].sort((a, b) => a.id - b.id);
      },
      async findUnique({ where }) {
        return products.get(where.id) || null;
      },
      async create({ data }) {
        if ([...products.values()].some((product) => product.sku === data.sku)) {
          throw prismaError('P2002');
        }
        const product = {
          id: nextProductId++,
          description: null,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        products.set(product.id, product);
        return product;
      },
      async update({ where, data }) {
        const existing = products.get(where.id);
        if (!existing) throw prismaError('P2025');
        if ([...products.values()].some((product) => product.sku === data.sku && product.id !== where.id)) {
          throw prismaError('P2002');
        }
        const updated = { ...existing, ...data, updatedAt: new Date() };
        products.set(where.id, updated);
        return updated;
      },
      async delete({ where }) {
        const existing = products.get(where.id);
        if (!existing) throw prismaError('P2025');
        products.delete(where.id);
        return existing;
      },
    },
  };
}

before(async () => {
  const app = createApp({ db: await createFakeDatabase(), secret });
  server = app.listen(0);
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.status === 204 ? null : await response.json();
  return { response, data };
}

test('login, CRUD, validasi, dan pembatasan role', async () => {
  const login = await request('/auth/login', {
    method: 'POST',
    body: { email: 'admin@example.test', password: 'Admin123!' },
  });
  assert.equal(login.response.status, 200);
  assert.equal(login.data.data.user.role, 'ADMIN');
  const adminToken = login.data.data.token;

  const created = await request('/products', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Laptop Demo',
      sku: 'LTP-001',
      category: 'Komputer',
      price: 8500000,
      stock: 4,
      description: 'Produk uji.',
    },
  });
  assert.equal(created.response.status, 201);
  const productId = created.data.data.id;

  const list = await request('/products');
  assert.equal(list.response.status, 200);
  assert.ok(list.data.data.some((product) => product.id === productId));

  const detail = await request(`/products/${productId}`);
  assert.equal(detail.response.status, 200);
  assert.equal(detail.data.data.sku, 'LTP-001');

  const updated = await request(`/products/${productId}`, {
    method: 'PUT',
    token: adminToken,
    body: {
      name: 'Laptop Demo Baru',
      sku: 'LTP-001',
      category: 'Komputer',
      price: 8000000,
      stock: 3,
    },
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.data.data.description, null);
  assert.equal(updated.data.data.price, 8000000);

  const invalid = await request('/products', {
    method: 'POST',
    token: adminToken,
    body: { name: 'AB', sku: 'BAD', category: 'X', price: -1, stock: 1, extra: true },
  });
  assert.equal(invalid.response.status, 400);

  const duplicate = await request('/products', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Produk Duplikat',
      sku: 'LTP-001',
      category: 'Komputer',
      price: 1,
      stock: 1,
    },
  });
  assert.equal(duplicate.response.status, 409);

  const unauthenticated = await request('/products', {
    method: 'POST',
    body: {
      name: 'Produk Tanpa Token',
      sku: 'NO-TOKEN',
      category: 'Uji',
      price: 1,
      stock: 1,
    },
  });
  assert.equal(unauthenticated.response.status, 401);

  const studentLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'mahasiswa@example.test', password: 'Mhs12345!' },
  });
  assert.equal(studentLogin.response.status, 200);
  const forbidden = await request(`/products/${productId}`, {
    method: 'DELETE',
    token: studentLogin.data.data.token,
  });
  assert.equal(forbidden.response.status, 403);

  const deleted = await request(`/products/${productId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(deleted.response.status, 204);
  assert.equal(deleted.data, null);

  const missing = await request(`/products/${productId}`);
  assert.equal(missing.response.status, 404);
});

test('registrasi publik tidak menerima role ADMIN', async () => {
  const registration = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'Pengguna Baru',
      email: 'pengguna@example.test',
      password: 'Password123!',
      role: 'ADMIN',
    },
  });
  assert.equal(registration.response.status, 400);
});
