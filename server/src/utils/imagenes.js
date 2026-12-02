const fs = require('fs');
const path = require('path');

// Carpeta donde viven las fotos: client/public/zapatillas
// (Vite publica todo lo que está en client/public en la raíz del sitio)
const CARPETA = path.join(__dirname, '..', '..', '..', 'client', 'public', 'zapatillas');

// "New Balance 9060" -> "new-balance-9060" (sin tildes, espacios ni símbolos)
function slugify(texto) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function nombreArchivo(marca, nombre) {
  return `${slugify(`${marca} ${nombre}`)}.jpg`;
}

function existeImagen(archivo) {
  return fs.existsSync(path.join(CARPETA, archivo));
}

function imagenGenerica(marca, nombre) {
  return `https://placehold.co/600x400/png?text=${encodeURIComponent(`${marca} ${nombre}`)}`;
}

// Usa la foto real si existe; si no, la imagen genérica de siempre
function imagenProducto(marca, nombre) {
  const archivo = nombreArchivo(marca, nombre);
  return existeImagen(archivo) ? `/zapatillas/${archivo}` : imagenGenerica(marca, nombre);
}

module.exports = { CARPETA, slugify, nombreArchivo, existeImagen, imagenProducto };