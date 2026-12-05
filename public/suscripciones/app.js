const tablaSuscripciones = document.getElementById('tablaSuscripciones');
const formSuscripcion = document.getElementById('formSuscripcion');
const tituloForm = document.getElementById('tituloForm');



let listaSuscripciones = [];

document.addEventListener('DOMContentLoaded', cargarSuscripciones);

async function cargarSuscripciones() {
    try {
        const res = await fetch('/api/suscripciones');
        listaSuscripciones = await res.json();

        tablaSuscripciones.innerHTML = '';
        listaSuscripciones.forEach(suscripcion => {
            const fechaInicio = suscripcion.FechaInicio ? suscripcion.FechaInicio.split('T')[0] : '-';
            const fechaFin = suscripcion.FechaFin ? suscripcion.FechaFin.split('T')[0] : '-';
            const estadoHtml = suscripcion.Estado
                ? '<span class="badge-activo">Activo</span>'
                : '<span class="badge-inactivo">Inactivo</span>';

            tablaSuscripciones.innerHTML += `
                <tr>
                    <td class="col-center">${suscripcion.IdSuscripcion}</td>
                    <td class="col-center">${suscripcion.IdSocio}</td>
                    <td class="col-center">${suscripcion.IdPlan}</td>
                    <td>${fechaInicio}</td>
                    <td>${fechaFin}</td>
                    <td>${estadoHtml}</td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Error cargando suscripciones:', error);
    }

}