import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiGet, apiPost, apiPut } from '../../services/api.js';
import { getAuth } from '../../services/auth.js';
import FormField from '../../components/FormField.jsx';
import '../../styles/forms.css';
import '../../styles/admin-products.css';

const VACIO = { nombre: '', brandId: '', precio: '', descripcion: '', imagen: '' };

function validar(datos) {
  const errores = {};
  if (datos.nombre.trim().length < 2) errores.nombre = 'El nombre es obligatorio';
  if (!datos.brandId) errores.brandId = 'Selecciona una marca';
  if (!(Number(datos.precio) > 0)) errores.precio = 'El precio debe ser mayor a 0';
  if (datos.imagen.trim() && !/^(https?:\/\/|\/)/.test(datos.imagen.trim())) {
    errores.imagen = 'La imagen debe empezar por http://, https:// o / (foto local, ej. /zapatillas/nike-air-max-90.jpg)';
  }
  return errores;
}

export default function AdminProductFormPage() {
  const { id } = useParams();
  // La "key" reinicia el formulario al pasar de "nueva" a "editar"
  return <ProductForm key={id || 'nueva'} id={id} />;
}

function ProductForm({ id }) {
  const editando = Boolean(id);
  const navigate = useNavigate();
  const [marcas, setMarcas] = useState([]);
  const [datos, setDatos] = useState(VACIO);
  const [cargando, setCargando] = useState(editando);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    apiGet('/brands')
      .then(setMarcas)
      .catch(() => setMarcas([]));
  }, []);

  useEffect(() => {
    if (!editando) return undefined;
    let active = true;
    apiGet(`/admin/products/${id}`, getAuth()?.token)
      .then((p) => {
        if (!active) return;
        setDatos({
          nombre: p.nombre,
          brandId: String(p.brandId),
          precio: String(p.precio),
          descripcion: p.descripcion || '',
          imagen: p.imagen || '',
        });
        setCargando(false);
      })
      .catch(() => {
        if (!active) return;
        setErrorGeneral('No se encontró la zapatilla.');
        setCargando(false);
      });
    return () => {
      active = false;
    };
  }, [editando, id]);

  function handleChange(event) {
    const { name, value } = event.target;
    setDatos((prev) => ({ ...prev, [name]: value }));
    setErrores((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorGeneral('');

    const encontrados = validar(datos);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    const payload = {
      nombre: datos.nombre.trim(),
      brandId: Number(datos.brandId),
      precio: Number(datos.precio),
      descripcion: datos.descripcion.trim(),
      imagen: datos.imagen.trim(),
    };

    setGuardando(true);
    try {
      const token = getAuth()?.token;
      if (editando) {
        await apiPut(`/admin/products/${id}`, payload, token);
      } else {
        await apiPost('/admin/products', payload, token);
      }
      navigate('/admin/productos', {
        state: {
          aviso: editando
            ? `Se guardaron los cambios de "${payload.nombre}".`
            : `"${payload.nombre}" se creó. Ahora asígnale stock en la sección Stock.`,
        },
      });
    } catch (error) {
      setErrorGeneral(
        error.status === 400 ? 'Revisa los datos de la zapatilla.' : 'No se pudo guardar. Intenta de nuevo.'
      );
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) {
    return <p className="admin-empty">Cargando zapatilla…</p>;
  }

  return (
    <section>
      <h1>{editando ? 'Editar zapatilla' : 'Nueva zapatilla'}</h1>
      <p className="admin-muted">
        {editando
          ? 'Cambia los datos y guarda.'
          : 'Se crea con las tallas 37 a 43 en stock 0. El stock se asigna en la sección Stock.'}
      </p>

      <form className="form-card admin-form" onSubmit={handleSubmit} noValidate>
        <FormField
          id="nombre"
          label="Nombre"
          value={datos.nombre}
          onChange={handleChange}
          error={errores.nombre}
        />

        <div className="form-field">
          <label htmlFor="brandId">Marca</label>
          <select
            id="brandId"
            name="brandId"
            value={datos.brandId}
            onChange={handleChange}
            aria-invalid={Boolean(errores.brandId)}
          >
            <option value="">Selecciona una marca</option>
            {marcas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </select>
          {errores.brandId && <p className="form-field__error">{errores.brandId}</p>}
        </div>

        <FormField
          id="precio"
          label="Precio (COP)"
          type="number"
          value={datos.precio}
          onChange={handleChange}
          error={errores.precio}
        />

        <div className="form-field">
          <label htmlFor="descripcion">Descripción</label>
          <textarea
            id="descripcion"
            name="descripcion"
            value={datos.descripcion}
            onChange={handleChange}
          />
        </div>

        <FormField
          id="imagen"
          label="Dirección (URL) de la imagen"
          value={datos.imagen}
          onChange={handleChange}
          error={errores.imagen}
        />
        <p className="form-field__hint">
          Opcional. Puede ser una URL de internet o una foto de la carpeta client/public/zapatillas
          (ej. /zapatillas/nike-air-max-90.jpg). Si la dejas vacía se busca la foto por marca y
          modelo, y si no existe se usa una imagen genérica.
        </p>
        {/^(https?:\/\/|\/)/.test(datos.imagen.trim()) && (
          <img className="admin-preview" src={datos.imagen.trim()} alt="Vista previa" />
        )}

        {errorGeneral && (
          <p className="form-alert form-alert--error" role="alert">
            {errorGeneral}
          </p>
        )}

        <div className="admin-form__actions">
          <button type="submit" className="admin-btn" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
          <Link to="/admin/productos" className="admin-btn admin-btn--secondary">
            Cancelar
          </Link>
        </div>
      </form>
    </section>
  );
}