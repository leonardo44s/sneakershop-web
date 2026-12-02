# Sprint 3 — Panel de administración

**Fechas:** 16/11/2026 – 27/11/2026
**Objetivo:** El administrador gestiona el catálogo, el stock por tallas y los pedidos; el producto queda funcionalmente completo.

## Sprint Review

| Historia | Responsable | Puntos | Estado |
|---|---|---|---|
| US-12 Gestionar el catálogo de zapatillas | Justo | 8 | Terminada |
| US-13 Gestionar el stock por tallas | Richard | 5 | Terminada |
| US-14 Gestionar pedidos y su estado | Justo (pantalla) y Richard (backend) | 8 | Terminada |
| US-03 Despliegue inicial | Richard | 3 | Devuelta al Product Backlog: pendiente de definición con el docente; el sistema se ejecuta en local |

**Puntos completados:** 21 de 21 comprometidos.
**Demostración:** creación, edición y desactivación de zapatillas; actualización del stock por talla reflejada en la tienda; recorrido de un pedido hasta Entregado y cancelación con devolución de stock.
**Pruebas automáticas:** 48 pruebas en verde (Jest + Supertest).

## Retrospectiva

**Qué salió bien**
- El producto quedó completo: la tienda y el panel de administración funcionan de principio a fin.
- Repartir US-14 entre backend y pantalla equilibró la carga entre los dos.
- Las transacciones protegen el stock al comprar y al cancelar pedidos.

**Qué mejorar**
- Trabajamos el sprint después de sus fechas planificadas, por eso los reportes de Jira no muestran un avance constante.
- El despliegue quedó pendiente por falta de definición; debimos aclararlo antes con el docente.
- Las pruebas automáticas dependen de la base de datos real y a veces fallan por conexión lenta; hubo que dar más tiempo a las pruebas de pedidos.

**Lecciones para próximos proyectos**
- Definir desde el inicio qué es obligatorio para la entrega final.
- Registrar el avance en Jira el mismo día que se trabaja.
- Usar una base de datos de prueba separada de la de desarrollo.