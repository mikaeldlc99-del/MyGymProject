// 1. Verificar sesión activa en todas las páginas
const usuarioActivo = JSON.parse(localStorage.getItem('usuarioGym'));
if (!usuarioActivo) {
  window.location.href = '/login';
}

// 2. Definir roles disponibles globalmente
const rol = (usuarioActivo.Rol || '').toLowerCase();
const esAdmin = rol === 'admin' || rol === 'administrador';
const esEntrenador = rol === 'entrenador';
const esRecepcion = rol === 'recepcion' || rol === 'recepción';

// 3. Ocultar enlaces o tarjetas según las clases del HTML
document.addEventListener('DOMContentLoaded', () => {
  if (!esAdmin) {
    document.querySelectorAll('.solo-admin').forEach(el => el.style.display = 'none');
  }
  if (!esAdmin && !esEntrenador) {
    document.querySelectorAll('.rol-entrenamiento').forEach(el => el.style.display = 'none');
  }
  if (!esAdmin && !esRecepcion) {
    document.querySelectorAll('.rol-recepcion').forEach(el => el.style.display = 'none');
  }
});

// 4. Función global para cerrar sesión
function cerrarSesion() {
  localStorage.removeItem('usuarioGym');
  window.location.href = '/login';
}

// 5. Función para bloquear el acceso directo por URL en páginas restringidas
function exigirRol(...rolesPermitidos) {
  if (esAdmin) return; // El Admin entra a todo
  if (!rolesPermitidos.includes(rol)) {
    alert('Acceso denegado: No tienes permisos para ver este módulo.');
    window.location.href = '/menu';
  }
}
