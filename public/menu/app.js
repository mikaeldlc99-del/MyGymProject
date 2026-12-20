const usuarioActivo = JSON.parse(localStorage.getItem('usuarioGym'));
if (!usuarioActivo) {
  window.location.href = '/login';
}

function cerrarSesion() {
  localStorage.removeItem('usuarioGym');
  window.location.href = '/login';
}
