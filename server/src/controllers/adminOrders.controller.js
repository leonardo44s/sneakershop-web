const prisma = require('../lib/prisma');

// A qué estados puede pasar un pedido desde cada estado
const TRANSICIONES = {
  Pendiente: ['Confirmado', 'Cancelado'],
  Confirmado: ['Enviado', 'Cancelado'],
  Enviado: ['Entregado'],
  Entregado: [],
  Cancelado: [],
};

const ESTADOS = Object.keys(TRANSICIONES);

const incluir = {
  user: true,
  items: { include: { product: { include: { brand: true } } } },
};

class EstadoError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function formatear(o) {
  return {
    id: o.id,
    codigo: o.codigo,
    estado: o.estado,
    fecha: o.fecha,
    total: Number(o.total),
    cliente: { nombre: o.user.nombre, correo: o.user.correo },
    entrega: { telefono: o.telefono, direccion: o.direccion, ciudad: o.ciudad },
    items: o.items.map((i) => ({
      nombre: i.product.nombre,
      marca: i.product.brand.nombre,
      talla: i.talla,
      cantidad: i.cantidad,
      subtotal: Number(i.precioUnitario) * i.cantidad,
    })),
    siguientes: TRANSICIONES[o.estado],
  };
}

async function listarPedidos(req, res, next) {
  try {
    const { estado } = req.query;
    const where = ESTADOS.includes(estado) ? { estado } : {};
    const pedidos = await prisma.order.findMany({
      where,
      include: incluir,
      orderBy: { fecha: 'desc' },
    });
    res.json(pedidos.map(formatear));
  } catch (error) {
    next(error);
  }
}

async function obtenerPedido(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const pedido = Number.isInteger(id)
      ? await prisma.order.findUnique({ where: { id }, include: incluir })
      : null;
    if (!pedido) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }
    return res.json(formatear(pedido));
  } catch (error) {
    return next(error);
  }
}

async function cambiarEstado(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const nuevo = req.body?.estado;

    if (!ESTADOS.includes(nuevo)) {
      return res.status(400).json({ message: 'Estado no válido' });
    }

    const pedido = Number.isInteger(id)
      ? await prisma.order.findUnique({ where: { id }, include: { items: true } })
      : null;
    if (!pedido) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    if (!TRANSICIONES[pedido.estado].includes(nuevo)) {
      return res
        .status(400)
        .json({ message: `No se puede pasar un pedido de ${pedido.estado} a ${nuevo}` });
    }

    const actualizado = await prisma.$transaction(
      async (tx) => {
        // Solo cambia si nadie lo cambió mientras tanto
        const cambio = await tx.order.updateMany({
          where: { id, estado: pedido.estado },
          data: { estado: nuevo },
        });
        if (cambio.count === 0) {
          throw new EstadoError(409, 'El pedido cambió mientras tanto. Recarga la página.');
        }

        // Al cancelar, las unidades vuelven al stock
        if (nuevo === 'Cancelado') {
          for (const item of pedido.items) {
            await tx.productSize.updateMany({
              where: { productId: item.productId, talla: item.talla },
              data: { stock: { increment: item.cantidad } },
            });
          }
        }

        return tx.order.findUnique({ where: { id }, include: incluir });
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return res.json(formatear(actualizado));
  } catch (error) {
    if (error instanceof EstadoError) {
      return res.status(error.status).json({ message: error.message });
    }
    return next(error);
  }
}

module.exports = { listarPedidos, obtenerPedido, cambiarEstado };