const infoUsuario = document.getElementById('infoUsuario');
if (infoUsuario && usuarioActivo) {
  infoUsuario.textContent = `👤 ${usuarioActivo.NombreUsuario} (${usuarioActivo.Rol})`;
}
