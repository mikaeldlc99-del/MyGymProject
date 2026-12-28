const tablaDiscos = document.getElementById('tablaDiscos');
const formDisco = document.getElementById('formDisco');
const tituloForm = document.getElementById('tituloForm');
const idDiscoEditando = document.getElementById('idDiscoEditando');
const pesoTotalEl = document.getElementById('pesoTotalGimnasio');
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

let listaDiscos = [];

document.addEventListener('DOMContentLoaded', cargarDiscos);

async function cargarDiscos() {
  try {
    const res = await fetch('/api/discos');
    listaDiscos = await res.json();
    renderizarTabla(listaDiscos);
  } catch (error) {
    console.error('Error cargando discos y pesas:', error);
  }
}

function obtenerBadgeEstado(estado) {
  if (estado === 'Disponible') return '<span class="badge-activo">Disponible</span>';
  if (estado === 'En Mantenimiento') return '<span class="badge-mantenimiento">En Mantenimiento</span>';
  return '<span class="badge-inactivo">Dañado</span>';
}

function renderizarTabla(discos) {
  tablaDiscos.innerHTML = '';
  let pesoAcumulado = 0;

  discos.forEach(d => {
    const subtotal = Number(d.PesoKg) * Number(d.CantidadTotal);
    if (d.Estado === 'Disponible') {
      pesoAcumulado += subtotal;
    }

    tablaDiscos.innerHTML += `
      <tr>
        <td class="col-center">${d.IdDiscoPesa}</td>
        <td><strong>${d.Tipo}</strong></td>
        <td class="col-center">${Number(d.PesoKg).toFixed(2)} kg</td>
        <td class="col-center">${d.CantidadTotal} unid.</td>
        <td class="col-center"><strong>${subtotal.toFixed(2)} kg</strong></td>
        <td class="col-center">${d.Material || '-'}</td>
        <td class="col-center">${obtenerBadgeEstado(d.Estado)}</td>
        <td class="col-center">
          <button class="btn-sm btn-edit" onclick="prepararEdicion(${d.IdDiscoPesa})">Editar</button>
          <button class="btn-sm btn-delete" onclick="eliminarDisco(${d.IdDiscoPesa})">Eliminar</button>
        </td>
      </tr>
    `;
  });

  pesoTotalEl.textContent = `Peso Disponible Total: ${pesoAcumulado.toFixed(2)} kg`;
}

function prepararEdicion(id) {
  const d = listaDiscos.find(item => item.IdDiscoPesa === id);
  if (!d) return;

  idDiscoEditando.value = d.IdDiscoPesa;
  document.getElementById('tipo').value = d.Tipo;
  document.getElementById('pesoKg').value = d.PesoKg;
  document.getElementById('cantidadTotal').value = d.CantidadTotal;
  document.getElementById('material').value = d.Material || 'Caucho / Bumper';
  document.getElementById('estado').value = d.Estado;

  tituloForm.textContent = `Editando Registro #${d.IdDiscoPesa}`;
  btnGuardar.textContent = 'Actualizar';
  btnCancelar.style.display = 'inline-block';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelarEdicion() {
  formDisco.reset();
  idDiscoEditando.value = '';
  tituloForm.textContent = 'Registrar / Editar Discos o Pesas';
  btnGuardar.textContent = 'Guardar';
  btnCancelar.style.display = 'none';
}

btnCancelar.addEventListener('click', cancelarEdicion);

formDisco.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = idDiscoEditando.value;
  const datos = {
    Tipo: document.getElementById('tipo').value,
    PesoKg: parseFloat(document.getElementById('pesoKg').value),
    CantidadTotal: parseInt(document.getElementById('cantidadTotal').value),
    Material: document.getElementById('material').value,
    Estado: document.getElementById('estado').value
  };

  const url = id ? `/api/discos/${id}` : '/api/discos';
  const metodo = id ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });

    const data = await res.json();

    if (res.ok) {
      alert(id ? 'Registro actualizado correctamente.' : 'Registro guardado correctamente.');
      cancelarEdicion();
      cargarDiscos();
    } else {
      alert(data.error || 'No se pudo guardar el registro.');
    }
  } catch (error) {
    console.error('Error al guardar discos/pesas:', error);
    alert('Error de conexión con el servidor.');
  }
});

async function eliminarDisco(id) {
  if (!confirm('¿Estás seguro de eliminar este registro del inventario?')) return;

  try {
    const res = await fetch(`/api/discos/${id}`, { method: 'DELETE' });
    if (res.ok) {
      cargarDiscos();
    } else {
      alert('No se pudo eliminar el registro.');
    }
  } catch (error) {
    console.error('Error al eliminar registro:', error);
  }
}
