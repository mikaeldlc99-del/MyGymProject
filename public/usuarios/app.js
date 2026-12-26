const tablaUsuarios = document.getElementById("tablaUsuarios");
const formUsuario = document.getElementById("formUsuario");
const tituloForm = document.getElementById("tituloForm");
const idUsuarioEditando = document.getElementById("idUsuarioEditando");
const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");
const inputNombreUsuario = document.getElementById("nombres");
const inputContrasena = document.getElementById("contrasena");
const selectRol = document.getElementById("rol");

// Verificar si hay sesión activa
const usuarioActivo = JSON.parse(localStorage.getItem("usuarioGym"));
if (!usuarioActivo) {
  window.location.href = "/login";
}

const rolActual = (usuarioActivo.Rol || "").toLowerCase();
const esAdmin = rolActual === "admin" || rolActual === "administrador";

if (!esAdmin) {
  alert('Acceso denegado: No tienes permisos de Administrador.');
  window.location.href = '/menu';
}

// Función para cerrar sesión (puedes llamarla desde un botón onclick="cerrarSesion()")
function cerrarSesion() {
  localStorage.removeItem("usuarioGym");
  window.location.href = "/login";
}

let listaUsuarios = [];

document.addEventListener("DOMContentLoaded", cargarUsuarios);

async function cargarUsuarios() {
  try {
    const res = await fetch("/api/usuarios");
    if (!res.ok) {
      throw new Error(`Error del servidor: ${res.status}`);
    }
    listaUsuarios = await res.json();

    tablaUsuarios.innerHTML = "";
    listaUsuarios.forEach((usuario) => {
      const botonEliminar = esAdmin
        ? `<button class="btn-sm btn-delete" onclick="eliminarUsuario(${usuario.IdUsuario})">Eliminar</button>`
        : "";

      const estadoHtml = usuario.Estado
        ? '<span class="badge-activo">Activo</span>'
        : '<span class="badge-inactivo">Inactivo</span>';

      tablaUsuarios.innerHTML += `
                <tr>
                    <td class="col-center">${usuario.IdUsuario}</td>
                    <td>${usuario.NombreUsuario}</td>
                    <td>${usuario.Rol}</td>
                    <td class="col-center">${estadoHtml}</td>
                    <td class="col-center">
                        <button class="btn-sm btn btn-edit btn-sm" onclick="editarUsuario(${usuario.IdUsuario})">Editar</button>
                        <button class="btn-sm ${usuario.Estado ? "btn-toggle" : "btn-activar" } " onclick="cambiarEstado(${usuario.IdUsuario})">
                            ${usuario.Estado ? "Desactivar" : "Activar"}
                        </button>
                        ${botonEliminar}
                    </td>
                </tr>
            `;
    });
  } catch (error) {
    console.error("Error al cargar Usuarios:", error);
  }
}

// Nueva función cambiarEstado:
async function cambiarEstado(id) {
  if (usuarioActivo && usuarioActivo.IdUsuario === id) {
    alert("No puedes desactivar el usuario con el que tienes sesión iniciada.");
    return;
  }

  try {
    const res = await fetch(`/api/usuarios/${id}/estado`, { method: "PATCH" });
    if (res.ok) {
      cargarUsuarios();
    } else {
      alert("No se pudo cambiar el estado del usuario.");
    }
  } catch (error) {
    console.error("Error al cambiar estado:", error);
  }
}

// 1. Cargar datos en el formulario al hacer clic en "Editar"
function editarUsuario(id) {
  const usuario = listaUsuarios.find((u) => u.IdUsuario === id);
  if (!usuario) return;

  idUsuarioEditando.value = usuario.IdUsuario;
  inputNombreUsuario.value = usuario.NombreUsuario;
  selectRol.value = usuario.Rol;

  // Contraseña opcional al editar
  inputContrasena.value = "";
  inputContrasena.required = false;
  inputContrasena.placeholder = "Dejar en blanco para mantener actual";

  tituloForm.textContent = `Editando Usuario #${usuario.IdUsuario}`;
  btnGuardar.textContent = "Actualizar Usuario";
  btnCancelar.style.display = "inline-block";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Resetear el formulario a modo creación
function cancelarEdicion() {
  formUsuario.reset();
  idUsuarioEditando.value = "";
  tituloForm.textContent = "Registrar Usuario";
  btnGuardar.textContent = "Guardar usuario";
  if (btnCancelar) btnCancelar.style = "none";
}

if (btnCancelar) {
  btnCancelar.addEventListener("click", cancelarEdicion);
}

// Guardar (Crea si no hay ID, Actualiza si hay ID en edición)
formUsuario.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = idUsuarioEditando.value;
  const datosUsuario = {
    NombreUsuario: document.getElementById("nombres").value.trim(),
    Clave: document.getElementById("contrasena").value.trim(),
    Rol: document.getElementById("rol").value.trim(),
  };

  const url = id ? `/api/usuarios/${id}` : "/api/usuarios";
  const metodo = id ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datosUsuario),
    });

    const data = await res.json();

    if (res.ok) {
      alert(
        id
          ? "Datos del usuario actualizados."
          : "Usuario registrado correctamente.",
      );
      cancelarEdicion();
      cargarUsuarios();
    } else {
      alert(data.error || "No se pudo guardar el Usuario");
    }
  } catch (error) {
    console.error("Error al guardar:", error);
    alert("Error de conexión con el servidor");
  }
});

async function eliminarUsuario(id) {
  // Evitar que el usuario logueado borre su propia cuenta por accidente
  if (usuarioActivo && usuarioActivo.IdUsuario === id) {
    alert("No puedes eliminar el usuario con el que tienes sesión iniciada.");
    return;
  }

  if (!confirm("¿Estás seguro de que deseas eliminar este usuario?")) {
    return;
  }

  try {
    const res = await fetch(`/api/usuarios/${id}`, {
      method: "DELETE",
      headers: {
        'x-rol': usuarioActivo.Rol
    }
    });

    const data = await res.json();

    if (res.ok) {
      alert("Usuario eliminado correctamente.");
      cargarUsuarios(); // Recarga la tabla automáticamente
    } else {
      alert(data.error || "No se pudo eliminar el usuario.");
    }
  } catch (error) {
    console.error("Error al eliminar usuario:", error);
    alert("Error de conexión con el servidor.");
  }
}
