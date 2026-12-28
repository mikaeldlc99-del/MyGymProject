const selectEvaluador = document.getElementById("selectEntrenador");
const selectSocio = document.getElementById("selectSocio");
const tablaEvaluaciones = document.getElementById('tablaEvaluaciones');
const formEvaluacion = document.getElementById('formEvaluacion');
const tituloForm = document.getElementById('tituloForm');
const idEvaluacionEditando = document.getElementById('idEvaluacionEditando');
const inputPeso = document.getElementById('pesoKg');
const inputAltura = document.getElementById('alturaCm');
const inputGrasa = document.getElementById('porcentajeGrasa');
const inputImc = document.getElementById('imcCalculado');
const inputObservaciones = document.getElementById('observaciones');
const buscarInput = document.getElementById('buscarEvaluacion');
const btnGuardar = document.getElementById('btnGuardar');
const btnCancelar = document.getElementById('btnCancelar');

// Verificar si hay sesión activa
const usuarioActivo = JSON.parse(localStorage.getItem("usuarioGym"));
if (!usuarioActivo) {
  window.location.href = "/login";
}

const rol = (usuarioActivo.Rol || '').toLowerCase();
if (rol !== 'admin' && rol !== 'administrador' && rol !== 'entrenador') {
  alert('Acceso denegado: No tienes permisos para el Área de Entrenamiento.');
  window.location.href = '/menu';
}

// Función para cerrar sesión (puedes llamarla desde un botón onclick="cerrarSesion()")
function cerrarSesion() {
  localStorage.removeItem("usuarioGym");
  window.location.href = "/login";
}

let listaEntrenadores = [];
let listaEvaluaciones = [];

document.addEventListener("DOMContentLoaded", () => {
  cargarEntrenadoresActivos();
  cargarSociosActivos();
  cargarEvaluaciones();
});

async function cargarSociosActivos() {
  try {
    const res = await fetch("/api/socios");
    const socios = await res.json();

    // Aquí debe ser selectSocio (no selectEvaluador)
    selectSocio.innerHTML =
      '<option value="" disabled selected>Seleccionar Socio a evaluar...</option>';

    const activos = socios.filter((socio) => socio.Estado);

    activos.forEach((socio) => {
      selectSocio.innerHTML += `
        <option value="${socio.IdSocio}">
          ${socio.Nombres} ${socio.Apellidos} (${socio.DNI})
        </option>
      `;
    });
  } catch (error) {
    console.error("Error cargando Socios:", error);
  }
}

async function cargarEntrenadoresActivos() {
  try {
    const res = await fetch("/api/entrenadores");
    const entrenadores = await res.json();

    selectEvaluador.innerHTML =
      '<option value="" disabled selected>Seleccionar Entrenador...</option>';

    const activos = entrenadores.filter((entrenador) => entrenador.Estado);

    activos.forEach((entrenador) => {
      selectEvaluador.innerHTML += `
        <option value="${entrenador.IdEntrenador}">
          ${entrenador.Nombres} ${entrenador.Apellidos}
        </option>
      `;
    });
  } catch (error) {
    console.error("Error cargando entrenadores:", error);
  }
}

// Cálculo automático de IMC en tiempo real
function calcularIMC() {
  const peso = parseFloat(inputPeso.value);
  const alturaM = parseFloat(inputAltura.value) / 100;

  if (peso > 0 && alturaM > 0) {
    const imc = peso / (alturaM * alturaM);
    let categoria = 'Normal';
    if (imc < 18.5) categoria = 'Bajo peso';
    else if (imc >= 25 && imc < 30) categoria = 'Sobrepeso';
    else if (imc >= 30) categoria = 'Obesidad';

    inputImc.value = `${imc.toFixed(1)} (${categoria})`;
  } else {
    inputImc.value = '';
  }
}

inputPeso.addEventListener('input', calcularIMC);
inputAltura.addEventListener('input', calcularIMC);

// Buscador en vivo
if (buscarInput) {
  buscarInput.addEventListener('input', () => {
    const texto = buscarInput.value.trim().toLowerCase();
    const filtradas = listaEvaluaciones.filter(ev =>
      ev.Socio.toLowerCase().includes(texto) ||
      ev.Entrenador.toLowerCase().includes(texto)
    );
    renderizarTabla(filtradas);
  });
}

async function cargarEvaluaciones() {
  try {
    const res = await fetch('/api/evaluaciones');
    listaEvaluaciones = await res.json();
    renderizarTabla(listaEvaluaciones);
  } catch (error) {
    console.error('Error al cargar evaluaciones:', error);
  }
}

function renderizarTabla(evaluaciones) {
  tablaEvaluaciones.innerHTML = '';

  evaluaciones.forEach(ev => {
    const alturaM = Number(ev.AlturaCm) / 100;
    const imc = alturaM > 0 ? (Number(ev.PesoKg) / (alturaM * alturaM)) : 0;
    const claseImc = (imc >= 18.5 && imc < 25) ? 'badge-imc-normal' : 'badge-imc-alerta';

    const fecha = new Date(ev.FechaEvaluacion).toLocaleDateString('es-PE', {
      timeZone: 'UTC'
    });

    tablaEvaluaciones.innerHTML += `
      <tr>
        <td class="col-center">${ev.IdEvaluacion}</td>
        <td>${ev.Socio}</td>
        <td>${ev.Entrenador}</td>
        <td class="col-center">${Number(ev.PesoKg).toFixed(1)} kg</td>
        <td class="col-center">${Number(ev.AlturaCm).toFixed(0)} cm</td>
        <td class="col-center"><span class="${claseImc}">${imc.toFixed(1)}</span></td>
        <td class="col-center">${ev.PorcentajeGrasa ? ev.PorcentajeGrasa + '%' : '-'}</td>
        <td>${ev.Observaciones || '-'}</td>
        <td class="col-center">${fecha}</td>
        <td class="col-center">
          <button class="btn-sm btn-edit" onclick="prepararEdicion(${ev.IdEvaluacion})">Editar</button>
          <button class="btn-sm btn-delete" onclick="eliminarEvaluacion(${ev.IdEvaluacion})">Eliminar</button>
        </td>
      </tr>
    `;
  });
}

function prepararEdicion(id) {
  const ev = listaEvaluaciones.find(e => e.IdEvaluacion === id);
  if (!ev) return;

  idEvaluacionEditando.value = ev.IdEvaluacion;
  selectSocio.value = ev.IdSocio;
  selectEvaluador.value = ev.IdEntrenador;
  inputPeso.value = ev.PesoKg;
  inputAltura.value = ev.AlturaCm;
  inputGrasa.value = ev.PorcentajeGrasa || '';
  inputObservaciones.value = ev.Observaciones || '';
  calcularIMC();

  tituloForm.textContent = `Editando Evaluación #${ev.IdEvaluacion}`;
  btnGuardar.textContent = 'Actualizar Evaluación';
  btnCancelar.style.display = 'inline-block';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelarEdicion() {
  formEvaluacion.reset();
  idEvaluacionEditando.value = '';
  inputImc.value = '';
  tituloForm.textContent = 'Registrar / Editar Evaluación Física';
  btnGuardar.textContent = 'Guardar Evaluación';
  btnCancelar.style.display = 'none';
}

btnCancelar.addEventListener('click', cancelarEdicion);

formEvaluacion.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = idEvaluacionEditando.value;
  const datos = {
    IdSocio: parseInt(selectSocio.value),
    IdEntrenador: parseInt(selectEvaluador.value),
    PesoKg: parseFloat(inputPeso.value),
    AlturaCm: parseFloat(inputAltura.value),
    PorcentajeGrasa: inputGrasa.value ? parseFloat(inputGrasa.value) : null,
    Observaciones: inputObservaciones.value.trim() || null
  };

  const url = id ? `/api/evaluaciones/${id}` : '/api/evaluaciones';
  const metodo = id ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });

    const data = await res.json();

    if (res.ok) {
      alert(id ? 'Evaluación actualizada correctamente.' : 'Evaluación registrada correctamente.');
      cancelarEdicion();
      cargarEvaluaciones();
    } else {
      alert(data.error || 'No se pudo guardar la evaluación.');
    }
  } catch (error) {
    console.error('Error al guardar evaluación:', error);
    alert('Error de conexión con el servidor.');
  }
});

async function eliminarEvaluacion(id) {
  if (!confirm('¿Estás seguro de eliminar esta evaluación física?')) return;

  try {
    const res = await fetch(`/api/evaluaciones/${id}`, { method: 'DELETE' });
    if (res.ok) {
      cargarEvaluaciones();
    } else {
      alert('No se pudo eliminar la evaluación.');
    }
  } catch (error) {
    console.error('Error al eliminar evaluación:', error);
  }
}



