const selectEvaluador = document.getElementById('selectEntrenador');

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

let listaEntrenadores = [];

document.addEventListener('DOMContentLoaded', () => {
    cargarEntrenadoresActivos();
    cargarSociosActivos();
});


async function cargarSociosActivos() {
    try {
        const res = await fetch('/api/entrenadores');
        const socios = await res.json();

        selectSocio.innerHTML = '<option value="" disabled selected>Seleccionar Socio *</option>';
        
                socios.forEach(socio => {
            const etiqueta = socio.Estado ? '' : ' (Inactivo)';
            selectSocio.innerHTML += `
                <option value="${socio.IdSocio}">
                    ${socio.Nombres} ${socio.Apellidos} - ${socio.DNI}${etiqueta}
                </option>
            `;
        });


        // Leer si viene un socioId en la URL (?socioId=5) y seleccionarlo automáticamente
        const params = new URLSearchParams(window.location.search);
        const socioIdUrl = params.get('socioId');
        if (socioIdUrl) {
            selectSocio.value = socioIdUrl;
        }
    } catch (error) {
        console.error('Error cargando socios activos:', error);
    }
}

async function cargarEntrenadoresActivos() {
    try {
        const res = await fetch('/api/entrenadores');
        listaEntrenadores = await res.json();

        selectEvaluador.innerHTML = '<option value="" disabled selected>Seleccionar Entrenador...</option>';
        listaEntrenadores.forEach(entrenador => {
            selectEvaluador.innerHTML += `
                <option value="${entrenador.idEntrenador}">
                    ${entrenador.Nombres} ${entrenador.Apellidos}
                </option> 
            `;
        });
    } catch (error) {
        console.error('Error cargando entrenadores:', error);
    }
}


