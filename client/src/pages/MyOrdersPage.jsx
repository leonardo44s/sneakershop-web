import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiGet } from '../services/api.js';
import { useAuth } from '../context/useAuth.js';
import { formatPrice } from '../utils/format.js';
import '../styles/my-orders.css';

const PASOS = ['Pendiente', 'Confirmado', 'Enviado', 'Entregado'];

const DESCRIPCION = {
  Pendiente: 'Recibimos tu pedido. Pronto lo confirmaremos.',
  Confirmado: 'Tu pedido fue confirmado y lo estamos preparando.',
  Enviado: 'Tu pedido va en camino. Recuerda que pagas al recibirlo.',
  Entregado: 'Tu pedido fue entregado. ¡Disfruta tus zapatillas!',
  Cancelado: 'Este pedido fue cancelado.',
};

function formatearFecha(fecha) {
  return new Date(fecha).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
}

// Línea de seguimiento: Pendiente → Confirmado → Enviado → Entregado
function Seguimiento({ estado }) {
  if (estado === 'Cancelado') {
    return <p className="tracker__cancelado">Pedido cancelado</p>;
  }
  const actual = PASOS.indexOf(estado);
  return (
    <ol className="tracker" aria-label={`Estado del pedido: ${estado}`}>
      {PASOS.map((paso, i) => (
        <li
          key={paso}
          className={`tracker__paso${i <= actual ? ' is-done' : ''}${i === actual ? ' is-current' : ''}`}
        >
          <span className="tracker__punto" aria-hidden="true" />
          <span className="tracker__texto">{paso}</span>
        </li>
      ))}
    </ol>
  );
}

export default function MyOrdersPage() {
  const { isLoggedIn, token, logout } = useAuth();
  const navigate = useNavigate();
  const [estado, setEstado] = useState({ cargado: false, pedidos: [], error: '' });
  const [abierto, setAbierto] = useState(null);

  useEffect(() => {
    if (!isLoggedIn) return undefined;
    let active = true;

    apiGet('/orders', token)
      .then((pedidos) => {
        if (active) setEstado({ cargado: true, pedidos, error: '' });
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          logout();
          navigate('/login?redirect=/mis-pedidos', { replace: true });
          return;
        }
        setEstado({
          cargado: true,
          pedidos: [],
          error:
            error.status === 403
              ? 'Esta sección es solo para cuentas de cliente.'
              : 'No pudimos cargar tus pedidos. Intenta de nuevo más tarde.',
        });
      });

    return () => {
      active = false;
    };
  }, [isLoggedIn, token, logout, navigate]);

  if (!isLoggedIn) {
    return <Navigate to="/login?redirect=/mis-pedidos" replace />;
  }

  return (
    <section className="my-orders">
      <h1>Mis pedidos</h1>

      {!estado.cargado && <p className="my-orders__message">Cargando tus pedidos…</p>}

      {estado.cargado && estado.error && (
        <p className="my-orders__message my-orders__message--error">{estado.error}</p>
      )}

      {estado.cargado && !estado.error && estado.pedidos.length === 0 && (
        <div className="my-orders__message">
          <p>Todavía no tienes pedidos.</p>
          <Link to="/" className="btn">
            Ir al catálogo
          </Link>
        </div>
      )}

      {estado.cargado && !estado.error && estado.pedidos.length > 0 && (
        <ul className="my-orders__list">
          {estado.pedidos.map((p) => {
            const unidades = p.items.reduce((suma, i) => suma + i.cantidad, 0);
            return (
              <li key={p.codigo} className="my-order">
                <div className="my-order__head">
                  <div>
                    <p className="my-order__code">{p.codigo}</p>
                    <p className="my-order__date">{formatearFecha(p.fecha)}</p>
                  </div>
                  <span className={`my-order__badge my-order__badge--${p.estado.toLowerCase()}`}>
                    {p.estado}
                  </span>
                </div>

                <Seguimiento estado={p.estado} />
                <p className="my-order__desc">{DESCRIPCION[p.estado]}</p>

                <div className="my-order__foot">
                  <span>
                    {unidades} {unidades === 1 ? 'producto' : 'productos'} ·{' '}
                    <strong>{formatPrice(p.total)}</strong>
                  </span>
                  <button
                    type="button"
                    className="my-order__toggle"
                    onClick={() => setAbierto(abierto === p.codigo ? null : p.codigo)}
                  >
                    {abierto === p.codigo ? 'Ocultar detalle' : 'Ver detalle'}
                  </button>
                </div>

                {abierto === p.codigo && (
                  <div className="my-order__detail">
                    <ul className="my-order__items">
                      {p.items.map((item, i) => (
                        <li key={i}>
                          <span>
                            {item.marca} {item.nombre} · Talla {item.talla} · x{item.cantidad}
                          </span>
                          <span>{formatPrice(item.subtotal)}</span>
                        </li>
                      ))}
                    </ul>
                    <p>
                      <strong>Entrega:</strong> {p.entrega.direccion}, {p.entrega.ciudad} · Tel.{' '}
                      {p.entrega.telefono}
                    </p>
                    <p>
                      <strong>Pago:</strong> contra entrega.
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
