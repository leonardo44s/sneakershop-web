const prisma = require('../lib/prisma');

function formatear(p) {
  return {
    id: p.id,
    nombre: p.nombre,
    marca: p.brand.nombre,
    activo: p.activo,
    tallas: p.sizes.map((s) => ({ talla: s.talla, stock: s.stock })),
  };
}

const incluir = { brand: true, sizes: { orderBy: { talla: 'asc' } } };

async function listarStock(req, res, next) {
  try {
    const productos = await prisma.product.findMany({ include: incluir, orderBy: { id: 'asc' } });
    res.json(productos.map(formatear));
  } catch (error) {
    next(error);
  }
}

// Revisa que cada talla traiga un stock entero mayor o igual a 0
function leerTallas(tallas) {
  if (!Array.isArray(tallas) || tallas.length === 0) return null;
  const resultado = [];
  for (const item of tallas) {
    const talla = String(item?.talla ?? '').trim();
    const texto = String(item?.stock ?? '').trim();
    const stock = Number(texto);
    if (!talla || texto === '' || !Number.isInteger(stock) || stock < 0) return null;
    resultado.push({ talla, stock });
  }
  return resultado;
}

async function actualizarStock(req, res, next) {
  try {
    const productId = Number.parseInt(req.params.productId, 10);
    const tallas = leerTallas(req.body?.tallas);
    if (!tallas) {
      return res
        .status(400)
        .json({ message: 'El stock debe ser un número entero mayor o igual a 0 en cada talla' });
    }

    const existe = Number.isInteger(productId)
      ? await prisma.product.findUnique({ where: { id: productId } })
      : null;
    if (!existe) {
      return res.status(404).json({ message: 'Zapatilla no encontrada' });
    }

    // Todas las tallas se guardan juntas: o se actualizan todas o ninguna
    await prisma.$transaction(
      tallas.map((t) =>
        prisma.productSize.upsert({
          where: { productId_talla: { productId, talla: t.talla } },
          update: { stock: t.stock },
          create: { productId, talla: t.talla, stock: t.stock },
        })
      )
    );

    const producto = await prisma.product.findUnique({ where: { id: productId }, include: incluir });
    return res.json(formatear(producto));
  } catch (error) {
    return next(error);
  }
}

module.exports = { listarStock, actualizarStock };