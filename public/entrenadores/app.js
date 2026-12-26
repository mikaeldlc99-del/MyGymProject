const tablaEntrenadores = document.getElementById("tablaEntrenadores");
const formEntrenador = document.getElementById("formEntrenador");
const tituloForm = document.getElementById("tituloForm");
const idEntrenadorEditando = document.getElementById("idEntrenadorEditando");
const selectEspecialidad = document.getElementById("idEspecialidad");
const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");

// Verificar sesión y permiso (Admin o Entrenador)
const usuarioActivo = JSON.parse(localStorage.getItem("usuarioGym"));
if (!usuarioActivo) {
    window.location.href = "/login";
}

const rol = (usuarioActivo.Rol || "").toLowerCase();
if (rol !== "admin" && rol !== "administrador" && rol !== "entrenador") {
    alert("Acceso denegado: No tienes permisos para el Área de Entrenamiento.");
    window.location.href = "/menu";
}

function cerrarSesion() {
    localStorage.removeItem("usuarioGym");
    window.location.href = "/login";
}

let listaEntrenadores = [];

document.addEventListener("DOMContentLoaded", () => {
    cargarEspecialidades();
    cargarEntrenadores();
});

async function cargarEspecialidades() {
    try {
        const res = await fetch("/api/especialidades");
        const especialidades = await res.json();

        selectEspecialidad.innerHTML =
            '<option value="">Seleccione especialidad...</option>';
        especialidades.forEach((esp) => {
            selectEspecialidad.innerHTML += `
        <option value="${esp.IdEspecialidad}">${esp.NombreEspecialidad}</option>
      `;
        });
    } catch (error) {
        console.error("Error al cargar especialidades:", error);
    }
}

async function cargarEntrenadores() {
    try {
        const res = await fetch("/api/entrenadores");
        listaEntrenadores = await res.json();

        tablaEntrenadores.innerHTML = "";
        listaEntrenadores.forEach((ent) => {
            const estadoHtml = ent.Estado
                ? '<span class="badge-activo">Activo</span>'
                : '<span class="badge-inactivo">Inactivo</span>';

            tablaEntrenadores.innerHTML += `
        <tr>
          <td class="col-center">${ent.IdEntrenador}</td>
          <td>${ent.Nombres} ${ent.Apellidos}</td>
          <td>${ent.Especialidad}</td>
          <td class="col-center">${ent.Telefono || "-"}</td>
          <td class="col-center">${estadoHtml}</td>
          <td class="col-center">
            <button class="btn-sm btn-edit" onclick="prepararEdicion(${ent.IdEntrenador})">Editar</button>
            <button class="btn-sm ${ent.Estado ? "btn-toggle" : "btn-activar"}" onclick="cambiarEstado(${ent.IdEntrenador})">
                ${ent.Estado ? "Desactivar" : "Activar"}
            </button>

          </td>
        </tr>
      `;
        });
    } catch (error) {
        console.error("Error al cargar entrenadores:", error);
    }
}

function prepararEdicion(id) {
    const ent = listaEntrenadores.find((e) => e.IdEntrenador === id);
    if (!ent) return;

    idEntrenadorEditando.value = ent.IdEntrenador;
    document.getElementById("nombres").value = ent.Nombres;
    document.getElementById("apellidos").value = ent.Apellidos;
    selectEspecialidad.value = ent.IdEspecialidad;
    document.getElementById("telefono").value = ent.Telefono || "";

    tituloForm.textContent = `Editando Entrenador #${ent.IdEntrenador}`;
    btnGuardar.textContent = "Actualizar Entrenador";
    btnCancelar.style.display = "inline-block";

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelarEdicion() {
    formEntrenador.reset();
    idEntrenadorEditando.value = "";
    tituloForm.textContent = "Registrar / Editar Entrenador";
    btnGuardar.textContent = "Guardar Entrenador";
    btnCancelar.style.display = "none";
}

btnCancelar.addEventListener("click", cancelarEdicion);

formEntrenador.addEventListener("submit", async (e) => {
    e.preventDefault();

    const id = idEntrenadorEditando.value;
    const datos = {
        Nombres: document.getElementById("nombres").value.trim(),
        Apellidos: document.getElementById("apellidos").value.trim(),
        IdEspecialidad: parseInt(selectEspecialidad.value),
        Telefono: document.getElementById("telefono").value.trim() || null,
    };

    const url = id ? `/api/entrenadores/${id}` : "/api/entrenadores";
    const metodo = id ? "PUT" : "POST";

    try {
        const res = await fetch(url, {
            method: metodo,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(datos),
        });

        const data = await res.json();

        if (res.ok) {
            alert(
                id
                    ? "Entrenador actualizado correctamente."
                    : "Entrenador registrado correctamente.",
            );
            cancelarEdicion();
            cargarEntrenadores();
        } else {
            alert(data.error || "No se pudo guardar el entrenador.");
        }
    } catch (error) {
        console.error("Error al guardar entrenador:", error);
        alert("Error de conexión con el servidor.");
    }
});

async function cambiarEstado(id) {
    try {
        const res = await fetch(`/api/entrenadores/${id}/estado`, {
            method: "PATCH",
        });
        if (res.ok) {
            cargarEntrenadores();
        } else {
            alert("No se pudo cambiar el estado del entrenador.");
        }
    } catch (error) {
        console.error("Error al cambiar estado:", error);
    }
}
