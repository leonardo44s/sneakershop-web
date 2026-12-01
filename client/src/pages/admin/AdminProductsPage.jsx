import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { apiGet, apiPatch } from '../../services/api.js';
import { getAuth } from '../../services/auth.js';
import { formatPrice } from '../../utils/format.js';
import '../../styles/admin-products.css';

export default function AdminProductsPage() {
  const location = useLocation();
  const [estado, setEstado] = useState({ cargado: false, productos: [], error: '' });
  const [aviso, setAviso] = useState(
    location.state?.aviso ? { tipo: 'ok', texto: location.state.aviso } : null
  );
  const [procesando, setProcesando] = useState(null);

  useEffect(() => {
    let active = true;
    apiGet('/admin/products', getAuth()?.token)
      .then((productos) => {
        if (active) setEstado({ cargado: true, productos, error: '' });
      })
      .catch(() => {
        if (active) {
          setEstado({ cargado: true, productos: [], error: 'No se pudieron cargar las zapatillas.' });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function cambiarActivo(producto) {
    setProcesando(producto.id);
    try {
      const actualizado = await apiPatch(
        `/admin/products/${producto.id}/activo`,
        { activo: !producto.activo },
        getAuth()?.token
      );
      setEstado((prev) => ({
        ...prev,
        productos: prev.productos.map((p) => (p.id === actualizado.id ? actualizado : p)),
      }));
      setAviso({
        tipo: 'ok',
        texto: actualizado.activo
          ? `"${actualizado.nombre}" se activó y ya aparece en la tienda.`
          : `"${actualizado.nombre}" se desactivó y ya no aparece en la tienda.`,
      });
    } catch {
      setAviso({ tipo: 'error', texto: 'No se pudo cambiar el estado. Intenta de nuevo.' });
    } finally {
      setProcesando(null);
    }
  }

  return (
    <section>
      <div className="admin-toolbar">
        <h1>Zapatillas</h1>
        <Link to="/admin/productos/nuevo" className="admin-btn">
          + Nueva zapatilla
        </Link>
      </div>

      {aviso && <p className={`admin-alert admin-alert--${aviso.tipo}`}>{aviso.texto}</p>}

      {!estado.cargado && <p className="admin-empty">Cargando zapatillas…</p>}
      {estado.cargado && estado.error && (
        <p className="admin-alert admin-alert--error">{estado.error}</p>
      )}

      {estado.cargado && !estado.error && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Imagen</th>
                <th>Nombre</th>
                <th>Marca</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {estado.productos.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.imagen ? (
                      <img className="admin-thumb" src={p.imagen} alt="" />
                    ) : (
                      <span className="admin-thumb" />
                    )}
                  </td>
                  <td>{p.nombre}</td>
                  <td>{p.marca}</td>
                  <td>{formatPrice(p.precio)}</td>
                  <td>
                    {p.stockTotal === 0 ? (
                      <span className="admin-badge admin-badge--danger">Agotado</span>
                    ) : (
                      `${p.stockTotal} und.`
                    )}
                  </td>
                  <td>
                    <span className={`admin-badge admin-badge--${p.activo ? 'ok' : 'off'}`}>
                      {p.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td>
                    <div className="admin-actions">
                      <Link
                        to={`/admin/productos/${p.id}`}
                        className="admin-btn admin-btn--secondary admin-btn--small"
                      >
                        Editar
                      </Link>
                      <button
                        type="button"
                        className={`admin-btn admin-btn--small ${p.activo ? 'admin-btn--danger' : 'admin-btn--secondary'}`}
                        disabled={procesando === p.id}
                        onClick={() => cambiarActivo(p)}
                      >
                        {p.activo ? 'Desactivar' : 'Activar'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
