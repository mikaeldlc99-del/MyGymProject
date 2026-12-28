const tablaPlanes = document.getElementById("tablaPlanes");
const formPlanes = document.getElementById("formPlanes");
const tituloForm = document.getElementById("tituloForm");
const idPlanEditando = document.getElementById("idPlanEditando");
const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");

// Verificar si hay sesión activa
const usuarioActivo = JSON.parse(localStorage.getItem("usuarioGym"));
if (!usuarioActivo) {
  window.location.href = "/login";
}

const rol = (usuarioActivo.Rol || '').toLowerCase();
const esAdmin = rol === 'admin' || rol === 'administrador';

if (!esAdmin) {
  document.querySelectorAll('.solo-admin').forEach(enlace => {
    enlace.style.display = 'none';
  });
}

function cerrarSesion() {
  localStorage.removeItem("usuarioGym");
  window.location.href = "/login";
}

let listaPlanes = [];

document.addEventListener("DOMContentLoaded", cargarPlanes);

// 1. Listar todos los planes (Activos e Inactivos)
async function cargarPlanes() {
  try {
    const res = await fetch("/api/planes/todos");
    listaPlanes = await res.json();

    tablaPlanes.innerHTML = "";
    listaPlanes.forEach((plan) => {
      const estadoHtml = plan.Estado
        ? '<span class="badge-activo">Activo</span>'
        : '<span class="badge-inactivo">Inactivo</span>';

      tablaPlanes.innerHTML += `
                <tr>
                    <td class="col-center">${plan.IdPlan}</td>
                    <td>${plan.NombrePlan}</td>
                    <td>${plan.Descripcion || "-"}</td>
                    <td class="col-center">${plan.DuracionDias} días</td>
                    <td class="col-center">S/ ${Number(plan.Precio).toFixed(2)}</td>
                    <td class="col-center">${estadoHtml}</td>
                    <td class="col-center">
                        <button class="btn-sm btn-edit" onclick="prepararEdicion(${plan.IdPlan})">Editar</button>
                        <button class="btn-sm ${plan.Estado ? "btn-toggle" : "btn-activar"} " onclick="cambiarEstado(${plan.IdPlan})">
                            ${plan.Estado ? "Desactivar" : "Activar"}
                        </button>
                    </td>
                </tr>
            `;
    });
  } catch (error) {
    console.error("Error cargando planes:", error);
  }
}

// 2. Cargar datos en el formulario al hacer clic en "Editar"
function prepararEdicion(id) {
  const plan = listaPlanes.find((p) => p.IdPlan === id);
  if (!plan) return;

  idPlanEditando.value = plan.IdPlan;
  document.getElementById("nombrePlan").value = plan.NombrePlan;
  document.getElementById("duracion").value = plan.DuracionDias;
  document.getElementById("precio").value = plan.Precio;
  document.getElementById("descripcion").value = plan.Descripcion || "";

  tituloForm.textContent = `Editando Plan #${plan.IdPlan}`;
  btnGuardar.textContent = "Actualizar Plan";
  btnCancelar.style.display = "inline-block";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// 3. Cancelar edición y limpiar formulario
function cancelarEdicion() {
  formPlanes.reset();
  idPlanEditando.value = "";
  tituloForm.textContent = "Registrar / Editar Plan";
  btnGuardar.textContent = "Guardar Plan";
  btnCancelar.style.display = "none";
}

btnCancelar.addEventListener("click", cancelarEdicion);

// 4. Guardar (POST) o Actualizar (PUT) Plan
formPlanes.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = idPlanEditando.value;
  const datosPlan = {
    NombrePlan: document.getElementById("nombrePlan").value.trim(),
    Descripcion: document.getElementById("descripcion").value.trim() || null,
    DuracionDias: parseInt(document.getElementById("duracion").value),
    Precio: parseFloat(document.getElementById("precio").value),
  };

  const url = id ? `/api/planes/${id}` : "/api/planes";
  const metodo = id ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datosPlan),
    });

    const data = await res.json();

    if (res.ok) {
      alert(
        id
          ? "Plan actualizado correctamente."
          : "Plan registrado correctamente.",
      );
      cancelarEdicion();
      cargarPlanes();
    } else {
      alert(data.error || "No se pudo guardar el plan.");
    }
  } catch (error) {
    console.error("Error al guardar plan:", error);
    alert("Error de conexión con el servidor.");
  }
});

// 5. Activar / Desactivar Plan
async function cambiarEstado(id) {
  try {
    const res = await fetch(`/api/planes/${id}/estado`, {
      method: "PATCH",
    });

    if (res.ok) {
      cargarPlanes();
    } else {
      alert("No se pudo cambiar el estado del plan.");
    }
  } catch (error) {
    console.error("Error al cambiar estado:", error);
  }
}
