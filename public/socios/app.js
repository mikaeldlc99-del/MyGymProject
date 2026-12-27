const tablaSocios = document.getElementById('tablaSocios');
const formSocio = document.getElementById('formSocio');
const tituloForm = document.getElementById('tituloForm');
const idSocioEditando = document.getElementById('idSocioEditando');
const btnGuardar = document.getElementById('btnGuardar');
const btnCancelar = document.getElementById('btnCancelar');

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


let listaSocios = [];

document.addEventListener('DOMContentLoaded', cargarSocios);

async function cargarSocios() {
    try {
        const res = await fetch('/api/socios');
        listaSocios = await res.json();

        tablaSocios.innerHTML = '';
        listaSocios.forEach(socio => {
            const fecha = socio.FechaRegistro ? socio.FechaRegistro.split('T')[0] : '-';
            const estadoHtml = socio.Estado
                ? '<span class="badge-activo">Activo</span>'
                : '<span class="badge-inactivo">Inactivo</span>';

            tablaSocios.innerHTML += `
                <tr>
                    <td class="col-center">${socio.IdSocio}</td>
                    <td>${socio.Nombres} ${socio.Apellidos}</td>
                    <td class="col-center">${socio.DNI}</td>
                    <td>${socio.Telefono || '-'}</td>
                    <td>${socio.Correo || '-'}</td>
                    <td class="col-center">${fecha}</td>
                    <td class="col-center">${estadoHtml}</td>
                    <td class="col-center">
                        <button class="btn-sm btn-edit" onclick="prepararEdicion(${socio.IdSocio})">Editar</button>
                        <button class="btn-sm ${socio.Estado ? "btn-toggle" : "btn-activar" }" onclick="cambiarEstado(${socio.IdSocio})">
                            ${socio.Estado ? 'Desactivar' : 'Activar'}
                        </button>
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Error cargando socios:', error);
    }
}

// Cargar los datos del socio seleccionado en el formulario
function prepararEdicion(id) {
    const socio = listaSocios.find(s => s.IdSocio === id);
    if (!socio) return;

    idSocioEditando.value = socio.IdSocio;
    document.getElementById('nombres').value = socio.Nombres;
    document.getElementById('apellidos').value = socio.Apellidos;
    document.getElementById('dni').value = socio.DNI;
    document.getElementById('telefono').value = socio.Telefono || '';
    document.getElementById('correo').value = socio.Correo || '';

    tituloForm.textContent = `Editando Socio #${socio.IdSocio}`;
    btnGuardar.textContent = 'Actualizar Socio';
    if (btnCancelar) btnCancelar.style.display = 'inline-block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Resetear el formulario a modo creación
function cancelarEdicion() {
    formSocio.reset();
    idSocioEditando.value = '';
    tituloForm.textContent = 'Nuevo Socio';
    btnGuardar.textContent = 'Registrar Socio';
    if (btnCancelar) btnCancelar.style.display = 'none';
}

if (btnCancelar) {
    btnCancelar.addEventListener('click', cancelarEdicion);
}

// Guardar (Crea si no hay ID, Actualiza si hay ID en edición)
formSocio.addEventListener('submit', async (e) => {
    e.preventDefault();

    const dniIngresado = document.getElementById('dni').value.trim();
const idEditando = idSocioEditando.value;

const dniDuplicado = listaSocios.some(
  s => s.DNI === dniIngresado && String(s.IdSocio) !== String(idEditando)
);

if (dniDuplicado) {
  alert(`Ya existe un socio registrado con el DNI ${dniIngresado}.`);
  return;
}


    const id = idSocioEditando.value;
    const datosSocio = {
        Nombres: document.getElementById('nombres').value.trim(),
        Apellidos: document.getElementById('apellidos').value.trim(),
        DNI: document.getElementById('dni').value.trim(),
        Telefono: document.getElementById('telefono').value.trim(),
        Correo: document.getElementById('correo').value.trim()
    };

    const url = id ? `/api/socios/${id}` : '/api/socios';
    /*
    • Si hay id: Usa `/api/socios/${id}` (ej. /api/socios/5) para apuntar al registro específico.
	• Si NO hay id: Usa '/api/socios' para crear uno nuevo.
    */
    const metodo = id ? 'PUT' : 'POST';
    /*
    • Si hay id: Elige 'PUT' (el método HTTP para actualizar datos).
    • Si NO hay id: Elige 'POST' (el método HTTP para guardar datos nuevos).
    */

    try {
        const res = await fetch(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datosSocio)
        });

        const data = await res.json();

        if (res.ok) {
            if (id) {
                // Si tiene ID, fue una EDICIÓN: se queda en Socios y recarga la tabla
                alert('Datos del socio actualizados.');
                cancelarEdicion();
                cargarSocios();
            } else {
                // Si NO tiene ID, fue un REGISTRO NUEVO: redirige a Suscripciones con su ID
                alert('Socio registrado. Ahora asígnale su primera suscripción.');
                window.location.href = `../suscripciones/index.html?socioId=${data.IdSocio}`;
            }
        } else {
            alert(data.error || 'No se pudo guardar el socio');
        }
    } catch (error) {
        console.error('Error al guardar:', error);
        alert('Error de conexión con el servidor');
    }
});

// Alternar estado Activo / Inactivo
async function cambiarEstado(id) {
    const socio = listaSocios.find(s => s.IdSocio === id);
    if (!socio) return;

    // Si está Inactivo (Estado == 0 / false), enviarlo a contratar suscripción
    if (!socio.Estado) {
        if (confirm(`Para activar a ${socio.Nombres} ${socio.Apellidos}, debes asignarle una suscripción. ¿Ir a Suscripciones ahora?`)) {
            window.location.href = `../suscripciones/index.html?socioId=${id}`;
        }
        return;
    }

    // Si está Activo, llamar a desactivarSocio para verificar suscripción vigente y avisar antes
    await desactivarSocio(id, `${socio.Nombres} ${socio.Apellidos}`);
}


async function desactivarSocio(idSocio, nombreSocio) {
  try {
    // 1. Consultar si tiene suscripción vigente
    const respCheck = await fetch(`/api/socios/${idSocio}/suscripcion-activa`);
    const dataCheck = await respCheck.json();

    // 2. Definir el mensaje según el resultado
    let mensajeConfirmacion = `¿Estás seguro de que deseas desactivar al socio ${nombreSocio}?`;

    if (dataCheck.tieneActiva) {
      mensajeConfirmacion = `⚠️ ATENCIÓN: El socio ${nombreSocio} tiene una suscripción ACTIVA (Vigente).\n\nSi lo desactivas, su suscripción activa también se CANCELARÁ automáticamente.\n\n¿Deseas continuar?`;
    }

    // 3. Mostrar el mensaje de confirmación antes de ejecutar cambios
    const confirmado = confirm(mensajeConfirmacion);
    if (!confirmado) return; // Si presiona "Cancelar", no hace nada

    // 4. Si acepta, desactivar socio y cancelar suscripción
    const respDesactivar = await fetch(`/api/socios/${idSocio}/desactivar`, {
      method: 'PUT'
    });

    if (respDesactivar.ok) {
      alert('Operación realizada con éxito.');
      cargarSocios(); // Recarga tu tabla de socios
    } else {
      alert('Hubo un error al desactivar el socio.');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Error de conexión con el servidor.');
  }
}


