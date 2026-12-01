const { describe, test, expect, beforeAll, afterAll } = require('@jest/globals');
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');

let adminToken;
let producto;
let original;

beforeAll(async () => {
  const admin = await request(app)
    .post('/api/auth/login')
    .send({ correo: 'admin@sneakershop.com', contrasena: process.env.ADMIN_PASSWORD });
  adminToken = admin.body.token;
  producto = await prisma.product.findFirst({
    where: { activo: true, nombre: { not: { startsWith: 'TEST ' } } },
    include: { sizes: true },
    orderBy: { id: 'asc' },
  });
  original = producto.sizes.map((s) => ({ talla: s.talla, stock: s.stock }));
});

afterAll(async () => {
  // Deja el stock como estaba
  for (const s of original) {
    await prisma.productSize.update({
      where: { productId_talla: { productId: producto.id, talla: s.talla } },
      data: { stock: s.stock },
    });
  }
  await prisma.$disconnect();
});

function comoAdmin(peticion) {
  return peticion.set('Authorization', `Bearer ${adminToken}`);
}

describe('Stock por talla (/api/admin/stock)', () => {
  test('lista las zapatillas con sus tallas', async () => {
    const res = await comoAdmin(request(app).get('/api/admin/stock'));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].tallas.length).toBeGreaterThan(0);
  });

  test('actualiza el stock y la tienda lo muestra de inmediato', async () => {
    const talla = original[0].talla;
    const res = await comoAdmin(request(app).put(`/api/admin/stock/${producto.id}`)).send({
      tallas: [{ talla, stock: 9 }],
    });
    expect(res.status).toBe(200);

    const tienda = await request(app).get(`/api/products/${producto.id}`);
    const enTienda = tienda.body.tallas.find((t) => t.talla === talla);
    expect(enTienda.stock).toBe(9);
  });

  test('rechaza stock negativo o con decimales', async () => {
    const talla = original[0].talla;
    const negativo = await comoAdmin(request(app).put(`/api/admin/stock/${producto.id}`)).send({
      tallas: [{ talla, stock: -1 }],
    });
    const decimal = await comoAdmin(request(app).put(`/api/admin/stock/${producto.id}`)).send({
      tallas: [{ talla, stock: 2.5 }],
    });
    expect(negativo.status).toBe(400);
    expect(decimal.status).toBe(400);
  });
});