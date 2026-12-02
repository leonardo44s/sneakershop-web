/* global jest */
const { describe, test, expect, beforeAll, afterAll } = require('@jest/globals');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');

// Supabase puede responder lento: damos más tiempo a la preparación y a cada prueba
jest.setTimeout(60000);

const correo = `test_admin_pedidos_${Date.now()}@correo.com`;
const contrasena = 'clave1234';
const entrega = { telefono: '3001234567', direccion: 'Calle 10 # 20-30', ciudad: 'Cali' };

let adminToken;
let clienteToken;
let talla;
let pedidoA;
let pedidoB;

async function stockActual() {
  const fila = await prisma.productSize.findUnique({ where: { id: talla.id } });
  return fila.stock;
}

beforeAll(async () => {
  const admin = await request(app)
    .post('/api/auth/login')
    .send({ correo: 'admin@sneakershop.com', contrasena: process.env.ADMIN_PASSWORD });
  adminToken = admin.body.token;

  await prisma.user.create({
    data: { nombre: 'Cliente Admin Pedidos', correo, contrasena: await bcrypt.hash(contrasena, 10) },
  });
  const cliente = await request(app).post('/api/auth/login').send({ correo, contrasena });
  clienteToken = cliente.body.token;

  talla = await prisma.productSize.findFirst({
    where: { stock: { gte: 2 }, product: { activo: true } },
    orderBy: { id: 'asc' },
  });

  const item = [{ productId: talla.productId, talla: talla.talla, cantidad: 1 }];
  const a = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${clienteToken}`)
    .send({ ...entrega, items: item });
  const b = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${clienteToken}`)
    .send({ ...entrega, items: item });
  pedidoA = await prisma.order.findUnique({ where: { codigo: a.body.codigo } });
  pedidoB = await prisma.order.findUnique({ where: { codigo: b.body.codigo } });
});

afterAll(async () => {
  // Deja el stock como estaba y borra los datos de prueba
  await prisma.productSize.update({ where: { id: talla.id }, data: { stock: talla.stock } });
  const user = await prisma.user.findUnique({ where: { correo } });
  if (user) {
    await prisma.order.deleteMany({ where: { userId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });
  }
  await prisma.$disconnect();
});

function cambiar(pedido, estado) {
  return request(app)
    .patch(`/api/admin/orders/${pedido.id}/estado`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ estado });
}

describe('Pedidos del administrador (/api/admin/orders)', () => {
  test('lista los pedidos con sus estados siguientes', async () => {
    const res = await request(app)
      .get('/api/admin/orders')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    const encontrado = res.body.find((p) => p.codigo === pedidoA.codigo);
    expect(encontrado.estado).toBe('Pendiente');
    expect(encontrado.siguientes).toEqual(['Confirmado', 'Cancelado']);
  });

  test('no permite saltar de Pendiente a Entregado', async () => {
    const res = await cambiar(pedidoA, 'Entregado');
    expect(res.status).toBe(400);
  });

  test('avanza Pendiente → Confirmado → Enviado → Entregado', async () => {
    expect((await cambiar(pedidoA, 'Confirmado')).body.estado).toBe('Confirmado');
    expect((await cambiar(pedidoA, 'Enviado')).body.estado).toBe('Enviado');
    const final = await cambiar(pedidoA, 'Entregado');
    expect(final.body.estado).toBe('Entregado');
    expect(final.body.siguientes).toEqual([]);
  });

  test('cancelar un pedido devuelve el stock', async () => {
    const antes = await stockActual();
    const res = await cambiar(pedidoB, 'Cancelado');
    expect(res.status).toBe(200);
    expect(await stockActual()).toBe(antes + 1);
  });

  test('un cliente no puede ver los pedidos del administrador (403)', async () => {
    const res = await request(app)
      .get('/api/admin/orders')
      .set('Authorization', `Bearer ${clienteToken}`);
    expect(res.status).toBe(403);
  });
});