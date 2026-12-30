// 1. Verificar sesión activa en todas las páginas
const usuarioActivo = JSON.parse(localStorage.getItem('usuarioGym'));
if (!usuarioActivo) {
  window.location.href = '/login';
}

// 2. Definir roles disponibles globalmente
const rol = (usuarioActivo.Rol || '').toLowerCase();
const esAdmin = rol === 'admin' || rol === 'administrador';
const esEntrenador = rol === 'entrenador' || rol === 'entrenador';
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
  localStorage.removeItem('tokenGym');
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

// ====== MODO CLARO / OSCURO GLOBAL ======
function aplicarTemaGuardado() {
  const tema = localStorage.getItem('temaGym') || 'oscuro';
  const btnTema = document.getElementById('btnTema');

  if (tema === 'claro') {
    document.body.classList.add('modo-claro');
    if (btnTema) btnTema.textContent = '🌙 Modo Oscuro';
  } else {
    document.body.classList.remove('modo-claro');
    if (btnTema) btnTema.textContent = '☀️ Modo Claro';
  }
}

function alternarTema() {
  const esClaro = document.body.classList.toggle('modo-claro');
  localStorage.setItem('temaGym', esClaro ? 'claro' : 'oscuro');
  aplicarTemaGuardado();
}

document.addEventListener('DOMContentLoaded', aplicarTemaGuardado);

if (!esAdmin) {
  document.querySelectorAll('.solo-admin').forEach(el => {
    const tarjetaPadre = el.closest('.card');
    if (tarjetaPadre) tarjetaPadre.style.display = 'none';
    else el.style.display = 'none';
  });
}

const tokenGym = localStorage.getItem('tokenGym');
if (!tokenGym && !window.location.pathname.includes('/login')) {
  window.location.href = '/login';
}

// Interceptor automático para enviar el Token en cada petición fetch()
const fetchOriginal = window.fetch;
window.fetch = async (url, options = {}) => {
  if (typeof url === 'string' && url.startsWith('/api/')) {
    options.headers = {
      ...options.headers,
      'Authorization': `Bearer ${localStorage.getItem('tokenGym')}`
    };
  }

  const respuesta = await fetchOriginal(url, options);

  // Si el servidor dice que el token expiró o es falso (401), expulsar al login
  if (respuesta.status === 401) {
    localStorage.removeItem('tokenGym');
    localStorage.removeItem('usuarioGym');
    window.location.href = '/login';
  }

  return respuesta;
};

