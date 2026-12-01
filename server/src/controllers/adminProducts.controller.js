const prisma = require('../lib/prisma');

// Tallas con las que nace cada zapatilla nueva (el stock lo asigna US-13)
const TALLAS = ['37', '38', '39', '40', '41', '42', '43'];

const incluir = { brand: true, sizes: true };

function imagenPorDefecto(marca, nombre) {
  return `https://placehold.co/600x400/png?text=${encodeURIComponent(`${marca} ${nombre}`)}`;
}

function formatear(p) {
  return {
    id: p.id,
    nombre: p.nombre,
    descripcion: p.descripcion,
    precio: Number(p.precio),
    imagen: p.imagenes[0] || null,
    activo: p.activo,
    brandId: p.brandId,
    marca: p.brand.nombre,
    stockTotal: p.sizes.reduce((suma, t) => suma + t.stock, 0),
  };
}

async function validarProducto(body) {
  const datos = {
    nombre: String(body?.nombre || '').trim(),
    descripcion: String(body?.descripcion || '').trim(),
    imagen: String(body?.imagen || '').trim(),
    brandId: Number.parseInt(body?.brandId, 10),
    precio: Number(body?.precio),
  };

  const errores = {};
  if (datos.nombre.length < 2) {
    errores.nombre = 'El nombre es obligatorio';
  }
  if (!Number.isInteger(datos.brandId)) {
    errores.brandId = 'Selecciona una marca';
  }
  if (!Number.isFinite(datos.precio) || datos.precio <= 0) {
    errores.precio = 'El precio debe ser mayor a 0';
  }
  if (datos.imagen && !/^https?:\/\//.test(datos.imagen)) {
    errores.imagen = 'La imagen debe ser una dirección que empiece por http:// o https://';
  }

  let brand = null;
  if (!errores.brandId) {
    brand = await prisma.brand.findUnique({ where: { id: datos.brandId } });
    if (!brand) errores.brandId = 'La marca no existe';
  }

  return { datos, errores, brand };
}

function leerId(req) {
  const id = Number.parseInt(req.params.id, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function listar(req, res, next) {
  try {
    const productos = await prisma.product.findMany({ include: incluir, orderBy: { id: 'asc' } });
    res.json(productos.map(formatear));
  } catch (error) {
    next(error);
  }
}

async function obtener(req, res, next) {
  try {
    const id = leerId(req);
    const producto = id ? await prisma.product.findUnique({ where: { id }, include: incluir }) : null;
    if (!producto) {
      return res.status(404).json({ message: 'Zapatilla no encontrada' });
    }
    return res.json(formatear(producto));
  } catch (error) {
    return next(error);
  }
}

async function crear(req, res, next) {
  try {
    const { datos, errores, brand } = await validarProducto(req.body);
    if (Object.keys(errores).length > 0) {
      return res.status(400).json({ message: 'Revisa los datos de la zapatilla', errores });
    }

    const producto = await prisma.product.create({
      data: {
        nombre: datos.nombre,
        descripcion: datos.descripcion || null,
        precio: datos.precio,
        brandId: datos.brandId,
        imagenes: [datos.imagen || imagenPorDefecto(brand.nombre, datos.nombre)],
        activo: true,
        sizes: { create: TALLAS.map((talla) => ({ talla, stock: 0 })) },
      },
      include: incluir,
    });

    return res.status(201).json(formatear(producto));
  } catch (error) {
    return next(error);
  }
}

async function actualizar(req, res, next) {
  try {
    const id = leerId(req);
    const existe = id ? await prisma.product.findUnique({ where: { id } }) : null;
    if (!existe) {
      return res.status(404).json({ message: 'Zapatilla no encontrada' });
    }

    const { datos, errores, brand } = await validarProducto(req.body);
    if (Object.keys(errores).length > 0) {
      return res.status(400).json({ message: 'Revisa los datos de la zapatilla', errores });
    }

    const producto = await prisma.product.update({
      where: { id },
      data: {
        nombre: datos.nombre,
        descripcion: datos.descripcion || null,
        precio: datos.precio,
        brandId: datos.brandId,
        imagenes: [datos.imagen || imagenPorDefecto(brand.nombre, datos.nombre)],
      },
      include: incluir,
    });

    return res.json(formatear(producto));
  } catch (error) {
    return next(error);
  }
}

async function cambiarActivo(req, res, next) {
  try {
    const id = leerId(req);
    if (typeof req.body?.activo !== 'boolean') {
      return res.status(400).json({ message: 'Indica si la zapatilla queda activa (true) o inactiva (false)' });
    }
    const existe = id ? await prisma.product.findUnique({ where: { id } }) : null;
    if (!existe) {
      return res.status(404).json({ message: 'Zapatilla no encontrada' });
    }

    const producto = await prisma.product.update({
      where: { id },
      data: { activo: req.body.activo },
      include: incluir,
    });

    return res.json(formatear(producto));
  } catch (error) {
    return next(error);
  }
}

module.exports = { listar, obtener, crear, actualizar, cambiarActivo };
