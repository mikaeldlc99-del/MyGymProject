const tablaUsuarios = document.getElementById('tablaUsuarios');
const formUsuario = document.getElementById('formUsuario');
const tituloForm = document.getElementById('tituloForm');
const idUsuarioEditando = document.getElementById('idUsuarioEditando');
const btnGuardar = document.getElementById('btnGuardar');
const btnCancelar = document.getElementById('btnCancelar');

// Verificar si hay sesión activa
const usuarioActivo = JSON.parse(localStorage.getItem('usuarioGym'));
if (!usuarioActivo) {
  window.location.href = '/login';
}

// Función para cerrar sesión (puedes llamarla desde un botón onclick="cerrarSesion()")
function cerrarSesion() {
  localStorage.removeItem('usuarioGym');
  window.location.href = '/login';
}

let listaUsuarios = [];

document.addEventListener('DOMContentLoaded', cargarUsuarios);

async function cargarUsuarios() {
    try {
        const res = await fetch('/api/usuarios');
        if (!res.ok) {
            throw new Error(`Error del servidor: ${res.status}`);
        }
        listaUsuarios = await res.json();

        tablaUsuarios.innerHTML = '';
        listaUsuarios.forEach(usuario => {
            tablaUsuarios.innerHTML += `
                <tr>
                    <td class="col-center">${usuario.IdUsuario}</td>
                    <td>${usuario.NombreUsuario}</td>
                    <td>${usuario.Rol}</td>
                    <td class="col-center">
                        <button class="btn-sm btn btn-edit btn-sm" onclick="editarUsuario(${usuario.IdUsuario})">Editar</button>
                        <button class="btn-sm btn btn-delete btn-sm" onclick="eliminarUsuario(${usuario.IdUsuario})">Eliminar</button>
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Error al cargar Usuarios:', error);
    }
}
