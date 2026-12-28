const tablaProductos = document.getElementById('tablaProductos');
const formProducto = document.getElementById('formProducto');
const tituloForm = document.getElementById('tituloForm');
const idProductoEditando = document.getElementById('idProductoEditando');
const inputNombre = document.getElementById('nombreProducto');
const selectCategoria = document.getElementById('categoria');
const inputPrecio = document.getElementById('precioVenta');
const inputStockActual = document.getElementById('stockActual');
const inputStockMinimo = document.getElementById('stockMinimo');
const buscarInput = document.getElementById('buscarProducto');
const btnGuardar = document.getElementById('btnGuardar');
const btnCancelar = document.getElementById('btnCancelar');

// Verificar sesión activa
const usuarioActivo = JSON.parse(localStorage.getItem('usuarioGym'));
if (!usuarioActivo) {
  window.location.href = '/login';
}

const rol = (usuarioActivo.Rol || '').toLowerCase();
const esAdmin = rol === 'admin' || rol === 'administrador';

if (!esAdmin) {
  document.querySelectorAll('.solo-admin').forEach(enlace => {
    enlace.style.display = 'none';
  });
}

function cerrarSesion() {
  localStorage.removeItem('usuarioGym');
  window.location.href = '/login';
}

let listaProductos = [];

document.addEventListener('DOMContentLoaded', cargarProductos);

if (buscarInput) {
  buscarInput.addEventListener('input', () => {
    const texto = buscarInput.value.trim().toLowerCase();
    const filtrados = listaProductos.filter(p =>
      p.NombreProducto.toLowerCase().includes(texto) ||
      p.Categoria.toLowerCase().includes(texto)
    );
    renderizarTabla(filtrados);
  });
}

async function cargarProductos() {
  try {
    const res = await fetch('/api/productos');
    listaProductos = await res.json();
    renderizarTabla(listaProductos);
  } catch (error) {
    console.error('Error cargando productos:', error);
  }
}

function renderizarTabla(productos) {
  tablaProductos.innerHTML = '';

  productos.forEach(p => {
    const estadoHtml = p.Estado
      ? '<span class="badge-activo">Activo</span>'
      : '<span class="badge-inactivo">Inactivo</span>';

    const alertaStock = p.StockActual <= p.StockMinimo
      ? `<span class="stock-bajo">${p.StockActual} (Bajo)</span>`
      : `<strong>${p.StockActual}</strong>`;

    tablaProductos.innerHTML += `
      <tr>
        <td class="col-center">${p.IdProducto}</td>
        <td>${p.NombreProducto}</td>
        <td class="col-center">${p.Categoria}</td>
        <td class="col-center">S/ ${Number(p.PrecioVenta).toFixed(2)}</td>
        <td class="col-center">${alertaStock}</td>
        <td class="col-center">${p.StockMinimo}</td>
        <td class="col-center">${estadoHtml}</td>
        <td class="col-center">
          <button class="btn-sm btn-edit" onclick="prepararEdicion(${p.IdProducto})">Editar</button>
          <button class="btn-sm ${p.Estado ? 'btn-toggle' : 'btn-activar'}" onclick="cambiarEstado(${p.IdProducto})">
            ${p.Estado ? 'Desactivar' : 'Activar'}
          </button>
        </td>
      </tr>
    `;
  });
}

function prepararEdicion(id) {
  const p = listaProductos.find(item => item.IdProducto === id);
  if (!p) return;

  idProductoEditando.value = p.IdProducto;
  inputNombre.value = p.NombreProducto;
  selectCategoria.value = p.Categoria;
  inputPrecio.value = p.PrecioVenta;
  inputStockActual.value = p.StockActual;
  inputStockMinimo.value = p.StockMinimo;

  tituloForm.textContent = `Editando Producto #${p.IdProducto}`;
  btnGuardar.textContent = 'Actualizar Producto';
  btnCancelar.style.display = 'inline-block';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelarEdicion() {
  formProducto.reset();
  idProductoEditando.value = '';
  tituloForm.textContent = 'Registrar / Editar Producto';
  btnGuardar.textContent = 'Guardar Producto';
  btnCancelar.style.display = 'none';
}

btnCancelar.addEventListener('click', cancelarEdicion);

formProducto.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = idProductoEditando.value;
  const datos = {
    NombreProducto: inputNombre.value.trim(),
    Categoria: selectCategoria.value,
    PrecioVenta: parseFloat(inputPrecio.value),
    StockActual: parseInt(inputStockActual.value),
    StockMinimo: parseInt(inputStockMinimo.value)
  };

  const url = id ? `/api/productos/${id}` : '/api/productos';
  const metodo = id ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });

    const data = await res.json();

    if (res.ok) {
      alert(id ? 'Producto actualizado correctamente.' : 'Producto registrado correctamente.');
      cancelarEdicion();
      cargarProductos();
    } else {
      alert(data.error || 'No se pudo guardar el producto.');
    }
  } catch (error) {
    console.error('Error al guardar producto:', error);
    alert('Error de conexión con el servidor.');
  }
});

async function cambiarEstado(id) {
  try {
    const res = await fetch(`/api/productos/${id}/estado`, { method: 'PATCH' });
    if (res.ok) {
      cargarProductos();
    } else {
      alert('No se pudo cambiar el estado del producto.');
    }
  } catch (error) {
    console.error('Error al cambiar estado:', error);
  }
}
