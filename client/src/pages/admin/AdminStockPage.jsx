import { useEffect, useState } from 'react';
import { apiGet, apiPut } from '../../services/api.js';
import { getAuth } from '../../services/auth.js';
import '../../styles/admin-stock.css';

const STOCK_BAJO = 2;

function indicador(stock) {
  if (stock === 0) return <span className="admin-badge admin-badge--danger">Agotado</span>;
  if (stock <= STOCK_BAJO) return <span className="admin-badge admin-badge--warn">Stock bajo</span>;
  return <span className="admin-badge admin-badge--ok">Disponible</span>;
}

export default function AdminStockPage() {
  const [productos, setProductos] = useState(null);
  const [error, setError] = useState('');
  const [seleccionado, setSeleccionado] = useState('');
  const [valores, setValores] = useState({});
  const [aviso, setAviso] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    apiGet('/admin/stock', getAuth()?.token)
      .then(setProductos)
      .catch(() => {
        setProductos([]);
        setError('No se pudo cargar el stock.');
      });
  }, []);

  const producto = productos?.find((p) => String(p.id) === seleccionado) || null;
  const invalidos = Object.entries(valores)
    .filter(([, valor]) => !/^\d+$/.test(valor))
    .map(([talla]) => talla);

  function elegirProducto(id) {
    setSeleccionado(id);
    setAviso(null);
    const elegido = productos.find((p) => String(p.id) === id);
    setValores(
      elegido ? Object.fromEntries(elegido.tallas.map((t) => [t.talla, String(t.stock)])) : {}
    );
  }

  function cambiar(talla, valor) {
    setValores((prev) => ({ ...prev, [talla]: valor }));
    setAviso(null);
  }

  async function guardar() {
    if (invalidos.length > 0) {
      setAviso({
        tipo: 'error',
        texto: 'El stock solo acepta números enteros mayores o iguales a 0.',
      });
      return;
    }
    setGuardando(true);
    try {
      const actualizado = await apiPut(
        `/admin/stock/${producto.id}`,
        { tallas: Object.entries(valores).map(([talla, valor]) => ({ talla, stock: Number(valor) })) },
        getAuth()?.token
      );
      setProductos((prev) => prev.map((p) => (p.id === actualizado.id ? actualizado : p)));
      setAviso({ tipo: 'ok', texto: 'Stock actualizado. La tienda ya muestra las nuevas cantidades.' });
    } catch {
      setAviso({ tipo: 'error', texto: 'No se pudo guardar el stock. Revisa los valores.' });
    } finally {
      setGuardando(false);
    }
  }

  if (productos === null) {
    return <p className="admin-empty">Cargando stock…</p>;
  }

  return (
    <section>
      <h1>Stock por talla</h1>
      <p className="admin-muted">Elige una zapatilla y actualiza las unidades de cada talla.</p>

      {error && <p className="admin-alert admin-alert--error">{error}</p>}

      <div className="form-field stock__select">
        <label htmlFor="producto">Zapatilla</label>
        <select id="producto" value={seleccionado} onChange={(e) => elegirProducto(e.target.value)}>
          <option value="">Selecciona una zapatilla</option>
          {productos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.marca} {p.nombre}
              {p.activo ? '' : ' (inactiva)'}
            </option>
          ))}
        </select>
      </div>

      {producto && (
        <div className="stock__panel">
          {aviso && <p className={`admin-alert admin-alert--${aviso.tipo}`}>{aviso.texto}</p>}
          <div className="stock__grid">
            {producto.tallas.map(({ talla }) => {
              const valor = valores[talla] ?? '';
              const valido = /^\d+$/.test(valor);
              return (
                <label key={talla} className={`stock__item${valido ? '' : ' stock__item--error'}`}>
                  <span className="stock__talla">Talla {talla}</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={valor}
                    aria-invalid={!valido}
                    onChange={(e) => cambiar(talla, e.target.value)}
                  />
                  {valido ? indicador(Number(valor)) : <span className="stock__error">Número inválido</span>}
                </label>
              );
            })}
          </div>
          <button type="button" className="admin-btn" disabled={guardando} onClick={guardar}>
            {guardando ? 'Guardando…' : 'Guardar stock'}
          </button>
        </div>
      )}

      <h2 className="stock__subtitle">Resumen del inventario</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Zapatilla</th>
              <th>Unidades</th>
              <th>Tallas agotadas</th>
              <th>Tallas con stock bajo</th>
            </tr>
          </thead>
          <tbody>
            {productos.map((p) => {
              const total = p.tallas.reduce((suma, t) => suma + t.stock, 0);
              const agotadas = p.tallas.filter((t) => t.stock === 0).length;
              const bajas = p.tallas.filter((t) => t.stock > 0 && t.stock <= STOCK_BAJO).length;
              return (
                <tr key={p.id}>
                  <td>
                    {p.marca} {p.nombre}
                  </td>
                  <td>{total}</td>
                  <td>
                    {agotadas > 0 ? (
                      <span className="admin-badge admin-badge--danger">{agotadas}</span>
                    ) : (
                      0
                    )}
                  </td>
                  <td>
                    {bajas > 0 ? <span className="admin-badge admin-badge--warn">{bajas}</span> : 0}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}