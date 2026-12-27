const tablaRutinas = document.getElementById('tablaRutinas');
const formRutina = document.getElementById('formRutina');
const tituloForm = document.getElementById('tituloForm');
const idRutinaEditando = document.getElementById('idRutinaEditando');
const selectSocio = document.getElementById('selectSocio');
const selectEntrenador = document.getElementById('selectEntrenador');
const inputNombre = document.getElementById('nombreRutina');
const inputDescripcion = document.getElementById('descripcion');
const buscarInput = document.getElementById('buscarRutina');
const btnGuardar = document.getElementById('btnGuardar');
const btnCancelar = document.getElementById('btnCancelar');

// Verificar sesión y rol
const usuarioActivo = JSON.parse(localStorage.getItem('usuarioGym'));
if (!usuarioActivo) {
  window.location.href = '/login';
}

const rol = (usuarioActivo.Rol || '').toLowerCase();
if (rol !== 'admin' && rol !== 'administrador' && rol !== 'entrenador') {
  alert('Acceso denegado: No tienes permisos para el Área de Entrenamiento.');
  window.location.href = '/menu';
}

function cerrarSesion() {
  localStorage.removeItem('usuarioGym');
  window.location.href = '/login';
}

let listaRutinas = [];

document.addEventListener('DOMContentLoaded', () => {
  cargarSociosActivos();
  cargarEntrenadoresActivos();
  cargarRutinas();
});

async function cargarSociosActivos() {
  try {
    const res = await fetch('/api/socios');
    const socios = await res.json();

    selectSocio.innerHTML = '<option value="" disabled selected>Seleccione un socio...</option>';
    socios.filter(s => s.Estado).forEach(socio => {
      selectSocio.innerHTML += `
        <option value="${socio.IdSocio}">${socio.Nombres} ${socio.Apellidos} (${socio.DNI})</option>
      `;
    });
  } catch (error) {
    console.error('Error cargando socios:', error);
  }
}

async function cargarEntrenadoresActivos() {
  try {
    const res = await fetch('/api/entrenadores');
    const entrenadores = await res.json();

    selectEntrenador.innerHTML = '<option value="" disabled selected>Seleccione un entrenador...</option>';
    entrenadores.filter(e => e.Estado).forEach(ent => {
      selectEntrenador.innerHTML += `
        <option value="${ent.IdEntrenador}">${ent.Nombres} ${ent.Apellidos}</option>
      `;
    });
  } catch (error) {
    console.error('Error cargando entrenadores:', error);
  }
}

if (buscarInput) {
  buscarInput.addEventListener('input', () => {
    const texto = buscarInput.value.trim().toLowerCase();
    const filtradas = listaRutinas.filter(r =>
      r.Socio.toLowerCase().includes(texto) ||
      r.Entrenador.toLowerCase().includes(texto) ||
      r.NombreRutina.toLowerCase().includes(texto)
    );
    renderizarTabla(filtradas);
  });
}

async function cargarRutinas() {
  try {
    const res = await fetch('/api/rutinas');
    listaRutinas = await res.json();
    renderizarTabla(listaRutinas);
  } catch (error) {
    console.error('Error cargando rutinas:', error);
  }
}

function renderizarTabla(rutinas) {
  tablaRutinas.innerHTML = '';

  rutinas.forEach(r => {
    const estadoHtml = r.Activo
      ? '<span class="badge-activo">Activa</span>'
      : '<span class="badge-inactivo">Inactiva</span>';

    const fecha = new Date(r.FechaAsignacion).toLocaleDateString('es-PE', {
      timeZone: 'UTC'
    });

    tablaRutinas.innerHTML += `
      <tr>
        <td class="col-center">${r.IdRutina}</td>
        <td>${r.Socio}</td>
        <td>${r.Entrenador}</td>
        <td><strong>${r.NombreRutina}</strong></td>
        <td class="col-descripcion">${r.Descripcion}</td>
        <td class="col-center">${fecha}</td>
        <td class="col-center">${estadoHtml}</td>
        <td class="col-center">
          <button class="btn-sm btn-edit" onclick="prepararEdicion(${r.IdRutina})">Editar</button>
          <button class="btn-sm ${r.Activo ? 'btn-toggle' : 'btn-activar'}" onclick="cambiarEstado(${r.IdRutina})">
            ${r.Activo ? 'Desactivar' : 'Activar'}
          </button>
        </td>
      </tr>
    `;
  });
}

function prepararEdicion(id) {
  const r = listaRutinas.find(item => item.IdRutina === id);
  if (!r) return;

  idRutinaEditando.value = r.IdRutina;
  selectSocio.value = r.IdSocio;
  selectEntrenador.value = r.IdEntrenador;
  inputNombre.value = r.NombreRutina;
  inputDescripcion.value = r.Descripcion;

  tituloForm.textContent = `Editando Rutina #${r.IdRutina}`;
  btnGuardar.textContent = 'Actualizar Rutina';
  btnCancelar.style.display = 'inline-block';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelarEdicion() {
  formRutina.reset();
  idRutinaEditando.value = '';
  tituloForm.textContent = 'Asignar / Editar Rutina';
  btnGuardar.textContent = 'Asignar Rutina';
  btnCancelar.style.display = 'none';
}

btnCancelar.addEventListener('click', cancelarEdicion);

formRutina.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = idRutinaEditando.value;
  const datos = {
    IdSocio: parseInt(selectSocio.value),
    IdEntrenador: parseInt(selectEntrenador.value),
    NombreRutina: inputNombre.value.trim(),
    Descripcion: inputDescripcion.value.trim()
  };

  const url = id ? `/api/rutinas/${id}` : '/api/rutinas';
  const metodo = id ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });

    const data = await res.json();

    if (res.ok) {
      alert(id ? 'Rutina actualizada correctamente.' : 'Rutina asignada correctamente.');
      cancelarEdicion();
      cargarRutinas();
    } else {
      alert(data.error || 'No se pudo guardar la rutina.');
    }
  } catch (error) {
    console.error('Error al guardar rutina:', error);
    alert('Error de conexión con el servidor.');
  }
});

async function cambiarEstado(id) {
  try {
    const res = await fetch(`/api/rutinas/${id}/estado`, { method: 'PATCH' });
    if (res.ok) {
      cargarRutinas();
    } else { 
      alert('No se pudo cambiar el estado de la rutina.');
    }
  } catch (error) {
    console.error('Error al cambiar estado:', error);
  }
}
