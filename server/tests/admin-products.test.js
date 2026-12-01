const { describe, test, expect, beforeAll, afterAll } = require('@jest/globals');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');

let adminToken;
let clienteToken;
let nike;
let creado;

beforeAll(async () => {
  const admin = await request(app)
    .post('/api/auth/login')
    .send({ correo: 'admin@sneakershop.com', contrasena: process.env.ADMIN_PASSWORD });
  adminToken = admin.body.token;
  clienteToken = jwt.sign({ id: 999, nombre: 'Cliente', rol: 'cliente' }, process.env.JWT_SECRET);
  nike = await prisma.brand.findUnique({ where: { nombre: 'Nike' } });
});

afterAll(async () => {
  // Borra las zapatillas de prueba (sus tallas se borran solas)
  await prisma.product.deleteMany({ where: { nombre: { startsWith: 'TEST ' } } });
  await prisma.$disconnect();
});

function comoAdmin(peticion, token = adminToken) {
  return peticion.set('Authorization', `Bearer ${token}`);
}

describe('Gestión de zapatillas (/api/admin/products)', () => {
  test('crea una zapatilla con sus 7 tallas en stock 0', async () => {
    const res = await comoAdmin(request(app).post('/api/admin/products')).send({
      nombre: 'TEST Zapatilla',
      brandId: nike.id,
      precio: 300000,
      descripcion: 'Creada por una prueba',
    });
    expect(res.status).toBe(201);
    creado = res.body;

    const detalle = await request(app).get(`/api/products/${creado.id}`);
    expect(detalle.status).toBe(200);
    expect(detalle.body.tallas).toHaveLength(7);
    expect(detalle.body.tallas.every((t) => t.stock === 0)).toBe(true);
  });

  test('rechaza nombre vacío y precio 0', async () => {
    const res = await comoAdmin(request(app).post('/api/admin/products')).send({
      nombre: '',
      brandId: nike.id,
      precio: 0,
    });
    expect(res.status).toBe(400);
    expect(res.body.errores.nombre).toBeTruthy();
    expect(res.body.errores.precio).toBeTruthy();
  });

  test('editar cambia el precio', async () => {
    const res = await comoAdmin(request(app).put(`/api/admin/products/${creado.id}`)).send({
      nombre: 'TEST Zapatilla',
      brandId: nike.id,
      precio: 350000,
    });
    expect(res.status).toBe(200);
    expect(res.body.precio).toBe(350000);
  });

  test('desactivar la oculta de la tienda pero sigue en el panel', async () => {
    const res = await comoAdmin(request(app).patch(`/api/admin/products/${creado.id}/activo`)).send({
      activo: false,
    });
    expect(res.status).toBe(200);

    const tienda = await request(app).get(`/api/products/${creado.id}`);
    expect(tienda.status).toBe(404);

    const panel = await comoAdmin(request(app).get('/api/admin/products'));
    const enPanel = panel.body.find((p) => p.id === creado.id);
    expect(enPanel.activo).toBe(false);
  });

  test('un cliente no puede gestionar zapatillas (403)', async () => {
    const res = await comoAdmin(request(app).get('/api/admin/products'), clienteToken);
    expect(res.status).toBe(403);
  });
});
