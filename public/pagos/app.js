const tablaPagos = document.getElementById('tablaPagos');
const ingresosHoyEl = document.getElementById('ingresosHoy');
const ingresosMesEl = document.getElementById('ingresosMes');
const totalPagosEl = document.getElementById('totalPagos');

const buscarSocioInput = document.getElementById('buscarSocio');
const filtroMetodoSelect = document.getElementById('filtroMetodo');
const fechaDesdeInput = document.getElementById('fechaDesde');
const fechaHastaInput = document.getElementById('fechaHasta');
const btnLimpiarFiltros = document.getElementById('btnLimpiarFiltros');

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

let listaPagos = [];

document.addEventListener('DOMContentLoaded', cargarPagos);

// Escuchar cambios en los filtros en tiempo real
buscarSocioInput.addEventListener('input', aplicarFiltros);
filtroMetodoSelect.addEventListener('change', aplicarFiltros);
fechaDesdeInput.addEventListener('change', aplicarFiltros);
fechaHastaInput.addEventListener('change', aplicarFiltros);

//Limpiar Filtros
btnLimpiarFiltros.addEventListener('click', () => {
  buscarSocioInput.value = '';
  filtroMetodoSelect.value = '';
  fechaDesdeInput.value = '';
  fechaHastaInput.value = '';
  aplicarFiltros();
});

async function cargarPagos() {
  try {
    const res = await fetch('/api/pagos');
    listaPagos = await res.json();

    calcularKPIs(listaPagos);
    renderizarTabla(listaPagos);
  } catch (error) {
    console.error('Error al cargar pagos:', error);
  }
}

function calcularKPIs(pagos) {
  const hoy = new Date();
  const hoyISO = hoy.toISOString().split('T')[0]; // YYYY-MM-DD
  const mesActual = hoyISO.slice(0, 7); // YYYY-MM

  let sumaHoy = 0;
  let sumaMes = 0;

  pagos.forEach(pago => {
    const monto = Number(pago.Monto) || 0;
    const fechaPagoISO = new Date(pago.FechaPago).toISOString().split('T')[0];

    if (fechaPagoISO === hoyISO) {
      sumaHoy += monto;
    }
    if (fechaPagoISO.startsWith(mesActual)) {
      sumaMes += monto;
    }
  });

  ingresosHoyEl.textContent = `S/ ${sumaHoy.toFixed(2)}`;
  ingresosMesEl.textContent = `S/ ${sumaMes.toFixed(2)}`;
  totalPagosEl.textContent = pagos.length;
}

// AplicarFiltros():
function aplicarFiltros() {
  const texto = buscarSocioInput.value.trim().toLowerCase();
  const metodo = filtroMetodoSelect.value.toLowerCase();
  const desde = fechaDesdeInput.value; // YYYY-MM-DD
  const hasta = fechaHastaInput.value; // YYYY-MM-DD

  const filtrados = listaPagos.filter(pago => {
    const coincideTexto =
      pago.Socio.toLowerCase().includes(texto) ||
      (pago.DNI && pago.DNI.includes(texto));

    const coincideMetodo =
      !metodo || pago.MetodoPago.toLowerCase().includes(metodo);

    const fechaPagoISO = new Date(pago.FechaPago).toISOString().split('T')[0];
    const coincideDesde = !desde || fechaPagoISO >= desde;
    const coincideHasta = !hasta || fechaPagoISO <= hasta;

    return coincideTexto && coincideMetodo && coincideDesde && coincideHasta;
  });

  renderizarTabla(filtrados);
}

function obtenerClaseMetodo(metodo) {
  const m = (metodo || '').toLowerCase();
  if (m.includes('efectivo')) return 'metodo-efectivo';
  if (m.includes('yape') || m.includes('plin')) return 'metodo-yape';
  if (m.includes('tarjeta')) return 'metodo-tarjeta';
  return 'metodo-otro';
}

function renderizarTabla(pagos) {
  tablaPagos.innerHTML = '';

  if (pagos.length === 0) {
    tablaPagos.innerHTML = `
      <tr>
        <td colspan="6" class="col-center">No se encontraron pagos registrados.</td>
      </tr>
    `;
    return;
  }

  pagos.forEach(pago => {
    const fechaFormateada = new Date(pago.FechaPago).toLocaleString('es-PE', {
      timeZone: 'UTC',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    const claseBadge = obtenerClaseMetodo(pago.MetodoPago);

    tablaPagos.innerHTML += `
      <tr>
        <td class="col-center">${pago.IdPago}</td>
        <td>${pago.Socio}</td>
        <td>${pago.PlanAdquirido}</td>
        <td class="col-center"><strong>S/ ${Number(pago.Monto).toFixed(2)}</strong></td>
        <td class="col-center">
          <span class="badge-metodo ${claseBadge}">${pago.MetodoPago}</span>
        </td>
        <td class="col-center">${fechaFormateada}</td>
      </tr>
    `;
  });
}
