const { describe, test, expect, beforeAll, afterAll } = require('@jest/globals');
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { nombreArchivo, imagenProducto } = require('../src/utils/imagenes');

let adminToken;
let nike;

beforeAll(async () => {
  const admin = await request(app)
    .post('/api/auth/login')
    .send({ correo: 'admin@sneakershop.com', contrasena: process.env.ADMIN_PASSWORD });
  adminToken = admin.body.token;
  nike = await prisma.brand.findUnique({ where: { nombre: 'Nike' } });
});

afterAll(async () => {
  await prisma.product.deleteMany({ where: { nombre: { startsWith: 'TEST IMG' } } });
  await prisma.$disconnect();
});

describe('Imágenes reales de las zapatillas', () => {
  test('el nombre del archivo sale de la marca y el modelo', () => {
    expect(nombreArchivo('Nike', 'Air Max 90')).toBe('nike-air-max-90.jpg');
    expect(nombreArchivo('New Balance', '9060')).toBe('new-balance-9060.jpg');
    expect(nombreArchivo('Puma', 'RS-X')).toBe('puma-rs-x.jpg');
  });

  test('sin foto en la carpeta usa la imagen genérica', () => {
    expect(imagenProducto('Marca Inventada', 'Modelo X')).toMatch(/^https:\/\/placehold\.co/);
  });

  test('el administrador puede guardar una ruta local /zapatillas/...', async () => {
    const res = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nombre: 'TEST IMG Local',
        brandId: nike.id,
        precio: 300000,
        imagen: '/zapatillas/test-img-local.jpg',
      });
    expect(res.status).toBe(201);
    expect(res.body.imagen).toBe('/zapatillas/test-img-local.jpg');
  });

  test('rechaza una imagen que no es URL ni ruta local', async () => {
    const res = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nombre: 'TEST IMG Mala', brandId: nike.id, precio: 300000, imagen: 'foto.jpg' });
    expect(res.status).toBe(400);
    expect(res.body.errores.imagen).toBeTruthy();
  });
});