// Pone la foto real a las zapatillas que ya están en la base de datos,
// sin borrar usuarios ni pedidos (a diferencia del seed).
// Uso (desde la carpeta server):  npm run images
require('dotenv').config();
const prisma = require('../src/lib/prisma');
const { CARPETA, nombreArchivo, existeImagen } = require('../src/utils/imagenes');

async function main() {
  const productos = await prisma.product.findMany({
    include: { brand: true },
    orderBy: { id: 'asc' },
  });

  let actualizadas = 0;
  const faltan = [];

  for (const p of productos) {
    const archivo = nombreArchivo(p.brand.nombre, p.nombre);
    if (!existeImagen(archivo)) {
      faltan.push(`${p.brand.nombre} ${p.nombre}  ->  ${archivo}`);
      continue;
    }
    await prisma.product.update({
      where: { id: p.id },
      data: { imagenes: [`/zapatillas/${archivo}`] },
    });
    actualizadas += 1;
  }

  console.log(`Carpeta revisada: ${CARPETA}`);
  console.log(`Zapatillas actualizadas: ${actualizadas} de ${productos.length}`);
  if (faltan.length > 0) {
    console.log('Faltan estas fotos (nombre exacto del archivo):');
    faltan.forEach((f) => console.log(`  - ${f}`));
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());