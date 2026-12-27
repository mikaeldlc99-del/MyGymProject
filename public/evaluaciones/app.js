const selectEvaluador = document.getElementById("selectEntrenador");
const selectSocio = document.getElementById("selectSocio");

// Verificar si hay sesión activa
const usuarioActivo = JSON.parse(localStorage.getItem("usuarioGym"));
if (!usuarioActivo) {
  window.location.href = "/login";
}

const rol = (usuarioActivo.Rol || "").toLowerCase();
const esAdmin = rol === "admin" || rol === "administrador";

if (!esAdmin) {
  document.querySelectorAll(".solo-admin").forEach((enlace) => {
    enlace.style.display = "none";
  });
}

// Función para cerrar sesión (puedes llamarla desde un botón onclick="cerrarSesion()")
function cerrarSesion() {
  localStorage.removeItem("usuarioGym");
  window.location.href = "/login";
}

let listaEntrenadores = [];

document.addEventListener("DOMContentLoaded", () => {
  cargarEntrenadoresActivos();
  cargarSociosActivos();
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




