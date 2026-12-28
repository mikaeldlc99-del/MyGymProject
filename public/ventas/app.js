const selectProducto = document.getElementById('selectProducto');
const inputPrecioUnitario = document.getElementById('precioUnitario');
const inputCantidad = document.getElementById('cantidad');
const btnAgregarCarrito = document.getElementById('btnAgregarCarrito');

const selectSocio = document.getElementById('selectSocio');
const selectMetodoPago = document.getElementById('metodoPago');
const tablaCarrito = document.getElementById('tablaCarrito');
const totalVentaEl = document.getElementById('totalVenta');
const btnProcesarVenta = document.getElementById('btnProcesarVenta');
const tablaHistorialVentas = document.getElementById('tablaHistorialVentas');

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

let productosDisponibles = [];
let carrito = [];

document.addEventListener('DOMContentLoaded', () => {
  cargarProductosActivos();
  cargarSocios();
  cargarHistorialVentas();
});

async function cargarProductosActivos() {
  try {
    const res = await fetch('/api/productos');
    const todos = await res.json();
    productosDisponibles = todos.filter(p => p.Estado && p.StockActual > 0);

    selectProducto.innerHTML = '<option value="">Seleccione un producto...</option>';
    productosDisponibles.forEach(p => {
      selectProducto.innerHTML += `
        <option value="${p.IdProducto}">
          ${p.NombreProducto} — S/ ${Number(p.PrecioVenta).toFixed(2)} (Stock: ${p.StockActual})
        </option>
      `;
    });
  } catch (error) {
    console.error('Error cargando productos:', error);
  }
}

async function cargarSocios() {
  try {
    const res = await fetch('/api/socios');
    const socios = await res.json();

    selectSocio.innerHTML = '<option value="">Cliente Mostrador (General)</option>';
    socios.forEach(s => {
      selectSocio.innerHTML += `
        <option value="${s.IdSocio}">${s.Nombres} ${s.Apellidos} (${s.DNI})</option>
      `;
    });
  } catch (error) {
    console.error('Error cargando socios:', error);
  }
}

selectProducto.addEventListener('change', () => {
  const id = parseInt(selectProducto.value);
  const prod = productosDisponibles.find(p => p.IdProducto === id);
  inputPrecioUnitario.value = prod ? Number(prod.PrecioVenta).toFixed(2) : '';
  inputCantidad.value = 1;
});

btnAgregarCarrito.addEventListener('click', () => {
  const id = parseInt(selectProducto.value);
  const cantidad = parseInt(inputCantidad.value);

  if (!id || !cantidad || cantidad <= 0) {
    alert('Seleccione un producto y una cantidad válida.');
    return;
  }

  const prod = productosDisponibles.find(p => p.IdProducto === id);
  if (!prod) return;

  const existente = carrito.find(item => item.IdProducto === id);
  const cantidadTotal = (existente ? existente.Cantidad : 0) + cantidad;

  if (cantidadTotal > prod.StockActual) {
    alert(`Stock insuficiente. Solo quedan ${prod.StockActual} unidades disponibles.`);
    return;
  }

  if (existente) {
    existente.Cantidad = cantidadTotal;
    existente.Subtotal = existente.Cantidad * existente.PrecioUnitario;
  } else {
    carrito.push({
      IdProducto: prod.IdProducto,
      NombreProducto: prod.NombreProducto,
      Cantidad: cantidad,
      PrecioUnitario: Number(prod.PrecioVenta),
      Subtotal: cantidad * Number(prod.PrecioVenta)
    });
  }

  renderizarCarrito();
});

function quitarDelCarrito(index) {
  carrito.splice(index, 1);
  renderizarCarrito();
}

function renderizarCarrito() {
  tablaCarrito.innerHTML = '';

  if (carrito.length === 0) {
    tablaCarrito.innerHTML = `
      <tr>
        <td colspan="5" class="col-center" style="color: #94a3b8;">Carrito vacío</td>
      </tr>
    `;
    totalVentaEl.textContent = 'S/ 0.00';
    return;
  }

  let total = 0;

  carrito.forEach((item, index) => {
    total += item.Subtotal;
    tablaCarrito.innerHTML += `
      <tr>
        <td>${item.NombreProducto}</td>
        <td class="col-center">${item.Cantidad}</td>
        <td class="col-center">S/ ${item.PrecioUnitario.toFixed(2)}</td>
        <td class="col-center"><strong>S/ ${item.Subtotal.toFixed(2)}</strong></td>
        <td class="col-center">
          <button type="button" class="btn-quitar" onclick="quitarDelCarrito(${index})">X</button>
        </td>
      </tr>
    `;
  });

  totalVentaEl.textContent = `S/ ${total.toFixed(2)}`;
}

btnProcesarVenta.addEventListener('click', async () => {
  if (carrito.length === 0) {
    alert('Agrega al menos un producto al carrito antes de cobrar.');
    return;
  }

  const total = carrito.reduce((acc, item) => acc + item.Subtotal, 0);

  const payload = {
    IdSocio: selectSocio.value ? parseInt(selectSocio.value) : null,
    IdUsuario: usuarioActivo.IdUsuario,
    MetodoPago: selectMetodoPago.value,
    Total: total,
    Items: carrito
  };

  try {
    const res = await fetch('/api/ventas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (res.ok) {
      alert(`Venta #${data.IdVenta} registrada por S/ ${total.toFixed(2)}.`);
      carrito = [];
      renderizarCarrito();
      selectProducto.value = '';
      inputPrecioUnitario.value = '';
      cargarProductosActivos(); // Actualiza los stocks en el desplegable
      cargarHistorialVentas();  // Actualiza la tabla inferior
    } else {
      alert(data.error || 'No se pudo procesar la venta.');
    }
  } catch (error) {
    console.error('Error al procesar venta:', error);
    alert('Error de conexión con el servidor.');
  }
});

async function cargarHistorialVentas() {
  try {
    const res = await fetch('/api/ventas');
    const ventas = await res.json();

    tablaHistorialVentas.innerHTML = '';
    ventas.forEach(v => {
      const fecha = new Date(v.FechaVenta).toLocaleDateString('es-PE', {
        timeZone: 'UTC'
      });

      tablaHistorialVentas.innerHTML += `
        <tr>
          <td class="col-center">${v.IdVenta}</td>
          <td>${v.Cliente}</td>
          <td>${v.ResumenProductos || '-'}</td>
          <td class="col-center">${v.MetodoPago}</td>
          <td class="col-center"><strong>S/ ${Number(v.Total).toFixed(2)}</strong></td>
          <td class="col-center">${v.Vendedor}</td>
          <td class="col-center">${fecha}</td>
        </tr>
      `;
    });
  } catch (error) {
    console.error('Error al cargar historial de ventas:', error);
  }
}
