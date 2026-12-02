const { describe, test, expect, beforeAll, afterAll } = require('@jest/globals');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');

const sello = Date.now();
const clienteA = { correo: `test_mis_pedidos_a_${sello}@correo.com`, contrasena: 'clave1234' };
const clienteB = { correo: `test_mis_pedidos_b_${sello}@correo.com`, contrasena: 'clave1234' };
const entrega = { telefono: '3001234567', direccion: 'Calle 10 # 20-30', ciudad: 'Cali' };

let tokenA;
let tokenB;
let adminToken;
let talla;
let codigo;

async function crearCliente({ correo, contrasena }) {
  await prisma.user.create({
    data: { nombre: 'Cliente Prueba', correo, contrasena: await bcrypt.hash(contrasena, 10) },
  });
  const res = await request(app).post('/api/auth/login').send({ correo, contrasena });
  return res.body.token;
}

beforeAll(async () => {
  tokenA = await crearCliente(clienteA);
  tokenB = await crearCliente(clienteB);
  const admin = await request(app)
    .post('/api/auth/login')
    .send({ correo: 'admin@sneakershop.com', contrasena: process.env.ADMIN_PASSWORD });
  adminToken = admin.body.token;

  talla = await prisma.productSize.findFirst({
    where: { stock: { gte: 1 }, product: { activo: true } },
    orderBy: { id: 'asc' },
  });
  const pedido = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ ...entrega, items: [{ productId: talla.productId, talla: talla.talla, cantidad: 1 }] });
  codigo = pedido.body.codigo;
});

afterAll(async () => {
  // Deja el stock como estaba y borra los datos de prueba
  await prisma.productSize.update({ where: { id: talla.id }, data: { stock: talla.stock } });
  const users = await prisma.user.findMany({
    where: { correo: { in: [clienteA.correo, clienteB.correo] } },
  });
  const ids = users.map((u) => u.id);
  await prisma.order.deleteMany({ where: { userId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  await prisma.$disconnect();
});

describe('GET /api/orders (mis pedidos)', () => {
  test('el cliente ve sus pedidos con el estado actual', async () => {
    const res = await request(app).get('/api/orders').set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    const pedido = res.body.find((p) => p.codigo === codigo);
    expect(pedido.estado).toBe('Pendiente');
    expect(pedido.items).toHaveLength(1);
  });

  test('un cliente no ve los pedidos de otro', async () => {
    const res = await request(app).get('/api/orders').set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(200);
    expect(res.body.find((p) => p.codigo === codigo)).toBeUndefined();
  });

  test('sin sesión responde 401', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(401);
  });

  test('el administrador no usa esta ruta (403)', async () => {
    const res = await request(app).get('/api/orders').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(403);
  });
});
