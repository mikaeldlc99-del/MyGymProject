// 1. Verificar sesión activa
const usuarioActivo = JSON.parse(localStorage.getItem('usuarioGym'));
if (!usuarioActivo) {
  window.location.href = '/login';
}

// 2. Normalizar el rol a minúsculas para evitar fallos ('Admin' o 'administrador')
const rol = (usuarioActivo.Rol || '').toLowerCase();
const esAdmin = rol === 'admin' || rol === 'administrador';

// 3. Ocultar módulos restringidos si NO es Administrador
if (!esAdmin) {
  document.querySelectorAll('.solo-admin').forEach(tarjeta => {
    tarjeta.style.display = 'none';
  });
}

function cerrarSesion() {
  localStorage.removeItem('usuarioGym');
  window.location.href = '/login';
}

const infoUsuario = document.getElementById('infoUsuario');
if (infoUsuario && usuarioActivo) {
  infoUsuario.textContent = `👤 ${usuarioActivo.NombreUsuario} (${usuarioActivo.Rol})`;
}

const esEntrenamiento = esAdmin || rol === 'entrenador';

if (!esEntrenamiento) {
  document.querySelectorAll('.rol-entrenamiento').forEach(tarjeta => {
    tarjeta.style.display = 'none';
  });
}