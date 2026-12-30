const infoUsuario = document.getElementById('infoUsuario');
if (infoUsuario && usuarioActivo) {
  infoUsuario.innerHTML = `<span class="icono-blanco">👤</span> ${usuarioActivo.NombreUsuario} (${usuarioActivo.Rol})`;
}
