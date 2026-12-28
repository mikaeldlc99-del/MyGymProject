const tablaMaquinas = document.getElementById('tablaMaquinas');
const formMaquina = document.getElementById('formMaquina');
const tituloForm = document.getElementById('tituloForm');
const idMaquinaEditando = document.getElementById('idMaquinaEditando');
const buscarInput = document.getElementById('buscarMaquina');
const btnGuardar = document.getElementById('btnGuardar');
const btnCancelar = document.getElementById('btnCancelar');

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

let listaMaquinas = [];

document.addEventListener('DOMContentLoaded', cargarMaquinas);

if (buscarInput) {
  buscarInput.addEventListener('input', () => {
    const texto = buscarInput.value.trim().toLowerCase();
    const filtradas = listaMaquinas.filter(m =>
      m.Nombre.toLowerCase().includes(texto) ||
      (m.Marca && m.Marca.toLowerCase().includes(texto)) ||
      m.Zona.toLowerCase().includes(texto)
    );
    renderizarTabla(filtradas);
  });
}

async function cargarMaquinas() {
  try {
    const res = await fetch('/api/maquinas');
    listaMaquinas = await res.json();
    renderizarTabla(listaMaquinas);
  } catch (error) {
    console.error('Error cargando máquinas:', error);
  }
}

function formatearFecha(fechaRaw) {
  if (!fechaRaw) return '-';
  return new Date(fechaRaw).toLocaleDateString('es-PE', { timeZone: 'UTC' });
}

function obtenerBadgeEstado(estado) {
  if (estado === 'Operativa') return '<span class="badge-activo">Operativa</span>';
  if (estado === 'En Mantenimiento') return '<span class="badge-mantenimiento">En Mantenimiento</span>';
  return '<span class="badge-inactivo">Fuera de Servicio</span>';
}

function renderizarTabla(maquinas) {
  tablaMaquinas.innerHTML = '';

  maquinas.forEach(m => {
    tablaMaquinas.innerHTML += `
      <tr>
        <td class="col-center">${m.IdMaquina}</td>
        <td><strong>${m.Nombre}</strong></td>
        <td>${m.Marca || '-'} <br><small style="color:#64748b;">${m.NumeroSerie || ''}</small></td>
        <td class="col-center">${m.Zona}</td>
        <td class="col-center">${formatearFecha(m.FechaAdquisicion)}</td>
        <td class="col-center">${formatearFecha(m.UltimoMantenimiento)}</td>
        <td class="col-center">${obtenerBadgeEstado(m.Estado)}</td>
        <td class="col-center">
          <button class="btn-sm btn-edit" onclick="prepararEdicion(${m.IdMaquina})">Editar</button>
          <button class="btn-sm btn-delete" onclick="eliminarMaquina(${m.IdMaquina})">Eliminar</button>
        </td>
      </tr>
    `;
  });
}

function prepararEdicion(id) {
  const m = listaMaquinas.find(item => item.IdMaquina === id);
  if (!m) return;

  idMaquinaEditando.value = m.IdMaquina;
  document.getElementById('nombre').value = m.Nombre;
  document.getElementById('marca').value = m.Marca || '';
  document.getElementById('numeroSerie').value = m.NumeroSerie || '';
  document.getElementById('zona').value = m.Zona;
  document.getElementById('estado').value = m.Estado;
  document.getElementById('imagenUrl').value = m.ImagenUrl || '';
  document.getElementById('fechaAdquisicion').value = m.FechaAdquisicion ? m.FechaAdquisicion.split('T')[0] : '';
  document.getElementById('ultimoMantenimiento').value = m.UltimoMantenimiento ? m.UltimoMantenimiento.split('T')[0] : '';

  tituloForm.textContent = `Editando Máquina #${m.IdMaquina}`;
  btnGuardar.textContent = 'Actualizar Máquina';
  btnCancelar.style.display = 'inline-block';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelarEdicion() {
  formMaquina.reset();
  idMaquinaEditando.value = '';
  tituloForm.textContent = 'Registrar / Editar Máquina';
  btnGuardar.textContent = 'Guardar Máquina';
  btnCancelar.style.display = 'none';
}

btnCancelar.addEventListener('click', cancelarEdicion);

formMaquina.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = idMaquinaEditando.value;
  const datos = {
    Nombre: document.getElementById('nombre').value.trim(),
    Marca: document.getElementById('marca').value.trim() || null,
    NumeroSerie: document.getElementById('numeroSerie').value.trim() || null,
    Zona: document.getElementById('zona').value,
    Estado: document.getElementById('estado').value,
    ImagenUrl: document.getElementById('imagenUrl').value.trim() || null,
    FechaAdquisicion: document.getElementById('fechaAdquisicion').value || null,
    UltimoMantenimiento: document.getElementById('ultimoMantenimiento').value || null
  };

  const url = id ? `/api/maquinas/${id}` : '/api/maquinas';
  const metodo = id ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });

    const data = await res.json();

    if (res.ok) {
      alert(id ? 'Máquina actualizada correctamente.' : 'Máquina registrada correctamente.');
      cancelarEdicion();
      cargarMaquinas();
    } else {
      alert(data.error || 'No se pudo guardar la máquina.');
    }
  } catch (error) {
    console.error('Error al guardar máquina:', error);
    alert('Error de conexión con el servidor.');
  }
});

async function eliminarMaquina(id) {
  if (!confirm('¿Estás seguro de eliminar esta máquina del inventario?')) return;

  try {
    const res = await fetch(`/api/maquinas/${id}`, { method: 'DELETE' });
    if (res.ok) {
      cargarMaquinas();
    } else {
      alert('No se pudo eliminar la máquina.');
    }
  } catch (error) {
    console.error('Error al eliminar máquina:', error);
  }
}
