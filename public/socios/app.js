const tablaSocios = document.getElementById('tablaSocios');
const formSocio = document.getElementById('formSocio');
const tituloForm = document.getElementById('tituloForm');
const idSocioEditando = document.getElementById('idSocioEditando');
const btnGuardar = document.getElementById('btnGuardar');
const btnCancelar = document.getElementById('btnCancelar');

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
                        <button class="btn-sm btn-toggle" onclick="cambiarEstado(${socio.IdSocio})">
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
    btnGuardar.textContent = 'Guardar Cambios';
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

    const id = idSocioEditando.value;
    const datosSocio = {
        Nombres: document.getElementById('nombres').value.trim(),
        Apellidos: document.getElementById('apellidos').value.trim(),
        DNI: document.getElementById('dni').value.trim(),
        Telefono: document.getElementById('telefono').value.trim(),
        Correo: document.getElementById('correo').value.trim()
    };

    const url = id ? `/api/socios/${id}` : '/api/socios';
    const metodo = id ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datosSocio)
        });

        const data = await res.json();

        if (res.ok) {
            cancelarEdicion();
            cargarSocios();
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
    try {
        const res = await fetch(`/api/socios/${id}/estado`, {
            method: 'PATCH'
        });

        if (res.ok) {
            cargarSocios();
        } else {
            alert('No se pudo cambiar el estado del socio');
        }
    } catch (error) {
        console.error('Error cambiando estado:', error);
    }
}
