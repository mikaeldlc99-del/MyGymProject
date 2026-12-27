const tablaSuscripciones = document.getElementById('tablaSuscripciones');
const formSuscripcion = document.getElementById('formSuscripcion');
const tituloForm = document.getElementById('tituloForm');

const selectSocio = document.getElementById('selectSocio');
const selectPlan = document.getElementById('selectPlan');
const selectMetodoPago = document.getElementById('selectMetodoPago');
const inputFechaInicio = document.getElementById('fechaInicio');
const inputFechaFin = document.getElementById('fechaFin');
const inputMontoCobrar = document.getElementById('montoCobrar');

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


let listaSuscripciones = [];
let listaPlanes = [];

// Al cargar la página, ejecutamos todas las cargas iniciales
document.addEventListener('DOMContentLoaded', () => {
    cargarSuscripciones();
    cargarSociosActivos();
    cargarPlanesActivos();
    cargarMetodosPago();
});

async function cargarSuscripciones() {
    try {
        const res = await fetch('/api/suscripciones');
        listaSuscripciones = await res.json();

        tablaSuscripciones.innerHTML = '';
        listaSuscripciones.forEach(suscripcion => {
            const fechaInicio = suscripcion.FechaInicio ? suscripcion.FechaInicio.split('T')[0] : '-';
            const fechaFin = suscripcion.FechaFin ? suscripcion.FechaFin.split('T')[0] : '-';
            /* 
            Limpieza de fecha (? ... .split('T')[0] : '-')
            • Qué hace: SQL Server envía las fechas en formato largo ISO, por ejemplo: "2026-12-05T00:00:00.000Z".
            • Cómo funciona:
            • El signo ? (operador ternario) pregunta: "¿Existe FechaInicio?".
            • Si existe, .split('T')[0] corta el texto justo donde está la letra T y se queda solo con la primera parte ("2026-12-05").
            • Si viene vacío (null), los dos puntos : devuelven un guion '-' para que no salga la palabra null en la tabla.
            */

            const esActivo = suscripcion.Estado && (suscripcion.Estado.toLowerCase().startsWith('activ') || suscripcion.Estado.toLowerCase() === 'vigente');
            /*
            Validación segura (&& suscripcion.Estado.toLowerCase().startsWith('activ'))
            • Qué hace: Verifica si la suscripción está activa sin importar si en SQL guardaste "Activo", "Activa" o "ACTIVO".
            • Cómo funciona:
            • && (Y lógico): Primero verifica que suscripcion.Estado no sea nulo antes de aplicarle funciones de texto (si intentaras usar .toLowerCase() sobre algo nulo, JavaScript daría error).
            • .toLowerCase(): Convierte el texto a minúsculas ("activa").
            • .startsWith('activ'): Revisa si empieza con "activ", cubriendo tanto "activo" como "activa".
            */
            const estadoHtml = esActivo
                ? `<span class="badge-activo">${suscripcion.Estado}</span>`
                : `<span class="badge-inactivo">${suscripcion.Estado || 'Inactivo'}</span>`;
                /*
                Etiqueta visual de color (const estadoHtml = esActivo ? ... : ...)
                • Qué hace: Elige qué diseño CSS (badge-activo en verde o badge-inactivo en rojo) se va a dibujar en la tabla.
                • Cómo funciona:
                • Si esActivo es verdadero (?), pinta el texto real que vino de la base de datos dentro de un <span> verde.
                • Si es falso (:), pinta el texto dentro de un <span> rojo (y si por alguna razón venía vacío, usa || 'Inactivo' como respaldo).
                */

            tablaSuscripciones.innerHTML += `
                <tr>
                    <td class="col-center">${suscripcion.IdSuscripcion}</td>
                    <td>${suscripcion.NombreSocio}</td>
                    <td class="col-center">${suscripcion.NombrePlan}</td>
                    <td class="col-center">${fechaInicio}</td>
                    <td class="col-center">${fechaFin}</td>
                    <td class="col-center">S/ ${Number(suscripcion.Monto || 0).toFixed(2)}</td>
                    <td class="col-center">${suscripcion.MetodoPago || 'No especificado'}</td>
                    <td class="col-center">${estadoHtml}</td>
                </tr>
            `;
            /*
            Respaldo numérico (|| 0 dentro de Number(...).toFixed(2))
            • Qué hace: Asegura que el precio siempre se muestre con dos decimales (por ejemplo, S/ 80.00).
            • Cómo funciona:
            • || 0 (O lógico): Si suscripcion.Monto viniera vacío (null o undefined), lo reemplaza automáticamente por 0.
            • Number(...).toFixed(2): Convierte ese valor a número y fuerza dos decimales (80 pasa a "80.00"), evitando que la página falle si algún registro no tiene pago asociado.
            */
        });
    } catch (error) {
        console.error('Error cargando suscripciones:', error);
    }
}

async function cargarSociosActivos() {
    try {
        const res = await fetch('/api/socios');
        const socios = await res.json();

        selectSocio.innerHTML = 
        '<option value="" disabled selected>Seleccionar Socio *</option>';
        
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

async function cargarPlanesActivos() {
    try {
        const res = await fetch('/api/planes');
        listaPlanes = await res.json();

        selectPlan.innerHTML = '<option value="" disabled selected>Seleccionar Plan *</option>';
        listaPlanes.forEach(plan => {
            selectPlan.innerHTML += `
                <option value="${plan.IdPlan}">
                    ${plan.NombrePlan} - S/ ${Number(plan.Precio).toFixed(2)} (${plan.DuracionDias} días)
                </option>
            `;
        });
    } catch (error) {
        console.error('Error cargando planes:', error);
    }
}

function cargarMetodosPago() {
    const metodos = ['Efectivo', 'Yape', 'Plin', 'Tarjeta', 'Transferencia'];
    selectMetodoPago.innerHTML = '<option value="" disabled selected>Método de Pago *</option>';
    metodos.forEach(metodo => {
        selectMetodoPago.innerHTML += `<option value="${metodo}">${metodo}</option>`;
    });
}

// Calcular fechas y monto automáticamente al cambiar de plan
selectPlan.addEventListener('change', () => {
    const idPlan = Number(selectPlan.value);
    const plan = listaPlanes.find(p => p.IdPlan === idPlan);
    if (!plan) return;

    const hoy = new Date();
    const inicioStr = hoy.toISOString().split('T')[0];

    const fin = new Date(hoy);
    fin.setDate(fin.getDate() + plan.DuracionDias);
    const finStr = fin.toISOString().split('T')[0];

    inputFechaInicio.value = `Fecha Inicio: ${inicioStr}`;
    inputFechaFin.value = `Fecha Fin: ${finStr}`;
    inputMontoCobrar.value = `Monto a Cobrar: S/ ${Number(plan.Precio).toFixed(2)}`;
});

// Registrar y cobrar suscripción
formSuscripcion.addEventListener('submit', async (e) => {
    e.preventDefault();

    const idPlan = Number(selectPlan.value);
    const plan = listaPlanes.find(p => p.IdPlan === idPlan);
    if (!plan) return;

    const datos = {
        IdSocio: Number(selectSocio.value),
        IdPlan: idPlan,
        FechaInicio: inputFechaInicio.value.replace('Fecha Inicio: ', ''),
        FechaFin: inputFechaFin.value.replace('Fecha Fin: ', ''),
        Monto: plan.Precio,
        MetodoPago: selectMetodoPago.value
    };

    try {
        const res = await fetch('/api/suscripciones', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
        });

        const data = await res.json();
        if (res.ok) {
            alert(data.mensaje);
            formSuscripcion.reset();
            // Limpiar el ?socioId= de la URL si existía
            window.history.replaceState({}, document.title, window.location.pathname);
            cargarSuscripciones();
        } else {
            alert(data.error || 'No se pudo registrar la suscripción');
        }
    } catch (error) {
        console.error('Error al registrar suscripción:', error);
        alert('Error de conexión con el servidor');
    }
});
