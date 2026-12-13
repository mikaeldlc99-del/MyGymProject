const formAsistencia = document.getElementById('formAsistencia');
const inputDni = document.getElementById('dni');
const divMensaje = document.getElementById('mensaje');
const tbody = document.getElementById('tabla-asistencias');

// Cargar las asistencias de hoy apenas abra la página
document.addEventListener('DOMContentLoaded', cargarAsistenciasHoy);

formAsistencia.addEventListener('submit', async (e) => {
  e.preventDefault(); // Evita que la página se recargue al enviar el form
  const dni = inputDni.value.trim();

  if (!dni) {
    mostrarMensaje('Por favor, ingresa un número de DNI.', 'error');
    return;
  }

  try {
    const res = await fetch('/api/asistencias', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dni })
    });
    const data = await res.json();

    if (data.ok) {
      mostrarMensaje(
        `<strong>✓ ACCESO PERMITIDO</strong><br>
         Socio: ${data.socio}<br>
         Plan: ${data.plan} (Vigente)`,
        'exito'
      );
      inputDni.value = '';
      cargarAsistenciasHoy(); // Actualiza la tabla automáticamente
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
      const fecha = new Date(item.FechaHoraEntrada).toLocaleDateString('es-PE');
      return `
        <tr>
          <td class="col-center">${item.IdAsistencia}</td>
          <td>${item.Socio}</td>
          <td class="col-center">${item.Clase}</td>
          <td class="col-center">${fecha}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Error al cargar asistencias:', err);
  }
}
