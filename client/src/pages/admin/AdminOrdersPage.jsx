import { Fragment, useEffect, useState } from 'react';
import { apiGet, apiPatch } from '../../services/api.js';
import { getAuth } from '../../services/auth.js';
import { formatPrice } from '../../utils/format.js';
import '../../styles/admin-orders.css';

const ESTADOS = ['Pendiente', 'Confirmado', 'Enviado', 'Entregado', 'Cancelado'];
const COLOR = {
  Pendiente: 'warn',
  Confirmado: 'info',
  Enviado: 'info',
  Entregado: 'ok',
  Cancelado: 'danger',
};
const ACCION = {
  Confirmado: 'Confirmar',
  Enviado: 'Marcar como enviado',
  Entregado: 'Marcar como entregado',
  Cancelado: 'Cancelar pedido',
};

function formatearFecha(fecha) {
  return new Date(fecha).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function AdminOrdersPage() {
  const [filtro, setFiltro] = useState('');
  const [consulta, setConsulta] = useState({ filtro: null, pedidos: [], error: '' });
  const [abierto, setAbierto] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    let active = true;
    const query = filtro ? `?estado=${filtro}` : '';
    apiGet(`/admin/orders${query}`, getAuth()?.token)
      .then((pedidos) => {
        if (active) setConsulta({ filtro, pedidos, error: '' });
      })
      .catch(() => {
        if (active) {
          setConsulta({ filtro, pedidos: [], error: 'No se pudieron cargar los pedidos.' });
        }
      });
    return () => {
      active = false;
    };
  }, [filtro]);

  const cargando = consulta.filtro !== filtro;

  async function cambiarEstado(pedido, nuevo) {
    if (
      nuevo === 'Cancelado' &&
      !window.confirm(`¿Cancelar el pedido ${pedido.codigo}? Sus unidades vuelven al stock.`)
    ) {
      return;
    }
    setProcesando(true);
    try {
      const actualizado = await apiPatch(
        `/admin/orders/${pedido.id}/estado`,
        { estado: nuevo },
        getAuth()?.token
      );
      setConsulta((prev) => ({
        ...prev,
        pedidos: prev.pedidos.map((p) => (p.id === actualizado.id ? actualizado : p)),
      }));
      setAviso({
        tipo: 'ok',
        texto: `Pedido ${actualizado.codigo}: ahora está ${actualizado.estado}.${
          nuevo === 'Cancelado' ? ' Sus unidades volvieron al stock.' : ''
        }`,
      });
    } catch (error) {
      setAviso({ tipo: 'error', texto: error.message || 'No se pudo cambiar el estado.' });
    } finally {
      setProcesando(false);
    }
  }

  return (
    <section>
      <div className="admin-toolbar">
        <h1>Pedidos</h1>
        <label className="orders__filter">
          Estado:
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">Todos</option>
            {ESTADOS.map((estado) => (
              <option key={estado} value={estado}>
                {estado}
              </option>
            ))}
          </select>
        </label>
      </div>

      {aviso && <p className={`admin-alert admin-alert--${aviso.tipo}`}>{aviso.texto}</p>}

      {cargando && <p className="admin-empty">Cargando pedidos…</p>}
      {!cargando && consulta.error && (
        <p className="admin-alert admin-alert--error">{consulta.error}</p>
      )}
      {!cargando && !consulta.error && consulta.pedidos.length === 0 && (
        <p className="admin-empty">
          No hay pedidos{filtro ? ` en estado ${filtro}` : ''}.
        </p>
      )}

      {!cargando && !consulta.error && consulta.pedidos.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {consulta.pedidos.map((p) => (
                <Fragment key={p.id}>
                  <tr>
                    <td>
                      <strong>{p.codigo}</strong>
                    </td>
                    <td>{p.cliente.nombre}</td>
                    <td>{formatearFecha(p.fecha)}</td>
                    <td>{formatPrice(p.total)}</td>
                    <td>
                      <span className={`admin-badge admin-badge--${COLOR[p.estado]}`}>{p.estado}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-btn admin-btn--secondary admin-btn--small"
                        onClick={() => setAbierto(abierto === p.id ? null : p.id)}
                      >
                        {abierto === p.id ? 'Ocultar' : 'Ver detalle'}
                      </button>
                    </td>
                  </tr>
                  {abierto === p.id && (
                    <tr className="orders__detail-row">
                      <td colSpan={6}>
                        <div className="orders__detail">
                          <div>
                            <h3>Productos</h3>
                            <ul className="orders__items">
                              {p.items.map((item, i) => (
                                <li key={i}>
                                  <span>
                                    {item.marca} {item.nombre} · Talla {item.talla} · x{item.cantidad}
                                  </span>
                                  <span>{formatPrice(item.subtotal)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h3>Entrega</h3>
                            <p>
                              {p.cliente.nombre} · {p.cliente.correo}
                            </p>
                            <p>
                              {p.entrega.direccion}, {p.entrega.ciudad}
                            </p>
                            <p>Teléfono: {p.entrega.telefono}</p>
                          </div>
                          <div>
                            <h3>Cambiar estado</h3>
                            {p.siguientes.length === 0 ? (
                              <p className="admin-muted">Este pedido ya está en su estado final.</p>
                            ) : (
                              <div className="admin-actions">
                                {p.siguientes.map((nuevo) => (
                                  <button
                                    key={nuevo}
                                    type="button"
                                    className={`admin-btn admin-btn--small${
                                      nuevo === 'Cancelado' ? ' admin-btn--danger' : ''
                                    }`}
                                    disabled={procesando}
                                    onClick={() => cambiarEstado(p, nuevo)}
                                  >
                                    {ACCION[nuevo]}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
