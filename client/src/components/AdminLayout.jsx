import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { apiGet } from '../services/api.js';
import { getAuth, logout } from '../services/auth.js';
import '../styles/admin.css';

export default function AdminLayout() {
  const navigate = useNavigate();
  const [nombre, setNombre] = useState(getAuth()?.user?.nombre || '');

  // Confirma con el backend que la sesión del administrador sigue siendo válida
  useEffect(() => {
    apiGet('/admin/me', getAuth()?.token)
      .then((data) => setNombre(data.user.nombre))
      .catch(() => {
        logout();
        navigate('/admin/login', { replace: true });
      });
  }, [navigate]);

  function handleLogout() {
    logout();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="admin">
      <header className="admin__header">
        <span className="admin__logo">SneakerShop · Admin</span>
        <nav className="admin__nav">
          <NavLink to="/admin" end>
            Inicio
          </NavLink>
          <NavLink to="/admin/productos">Productos</NavLink>
          <NavLink to="/admin/stock">Stock</NavLink>
          <NavLink to="/admin/pedidos">Pedidos</NavLink>
        </nav>
        <div className="admin__user">
          <span>{nombre}</span>
          <button type="button" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </header>
      <main className="admin__main">
        <Outlet />
      </main>
    </div>
  );
}