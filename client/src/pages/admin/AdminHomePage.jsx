import { Link } from 'react-router-dom';

export default function AdminHomePage() {
  return (
    <section>
      <h1>Panel de administración</h1>
      <p className="admin-muted">Elige qué quieres gestionar.</p>
      <div className="admin-cards">
        <Link to="/admin/productos" className="admin-card">
          <strong>Productos</strong>
          <span>Crear, editar y desactivar zapatillas.</span>
        </Link>
        <Link to="/admin/stock" className="admin-card">
          <strong>Stock por talla</strong>
          <span>Actualizar las unidades disponibles de cada talla.</span>
        </Link>
        <Link to="/admin/pedidos" className="admin-card">
          <strong>Pedidos</strong>
          <span>Revisar los pedidos y cambiar su estado.</span>
        </Link>
      </div>
    </section>
  );
}