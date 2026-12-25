const formAsistencia = document.getElementById('formAsistencia');
const inputDni = document.getElementById('dni');
const selectClase = document.getElementById('clase');
const divMensaje = document.getElementById('mensaje');
const tbody = document.getElementById('tabla-asistencias');

// Verificar si hay sesión activa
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


// Función para cerrar sesión (puedes llamarla desde un botón onclick="cerrarSesion()")
function cerrarSesion() {
  localStorage.removeItem('usuarioGym');
  window.location.href = '/login';
}


document.addEventListener('DOMContentLoaded', cargarAsistenciasHoy);

formAsistencia.addEventListener('submit', async (e) => {
  e.preventDefault();
  const dni = inputDni.value.trim();
  const clase = selectClase.value;

  if (!dni) {
    mostrarMensaje('Por favor, ingresa un número de DNI.', 'error');
    return;
  }

  try {
    const res = await fetch('/api/asistencias', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dni, clase })
    });
    const data = await res.json();

    if (data.ok) {
      mostrarMensaje(
        `<strong>✓ ACCESO PERMITIDO</strong><br>
         Socio: ${data.socio}<br>
         Plan: ${data.plan} (Vigente)<br>
         Área: ${clase}`,
        'exito'
      );
      inputDni.value = '';
      cargarAsistenciasHoy();
    } else {
      mostrarMensaje(`<strong>✕ ACCESO DENEGADO</strong><br>${data.mensaje}`, 'error');
    }
  } catch (err) {
    console.error(err);
    mostrarMensaje('Error de conexión con el servidor.', 'error');
  }
});

function mostrarMensaje(html, tipo) {
  divMensaje.innerHTML = html;
  divMensaje.className = `mensaje ${tipo}`;
}

async function cargarAsistenciasHoy() {
  try {
    const res = await fetch('/api/asistencias/hoy');
    const lista = await res.json();

    tbody.innerHTML = lista.map(item => {
      const fechaHora = new Date(item.FechaHoraEntrada).toLocaleString('es-PE', {
        timeZone: 'UTC',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });

      return `
        <tr>
          <td class="col-center">${item.IdAsistencia}</td>
          <td>${item.Socio}</td>
          <td class="col-center">${item.Clase}</td>
          <td class="col-center">${fechaHora}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Error al cargar asistencias:', err);
  }
}

