const infoUsuario = document.getElementById('infoUsuario');
if (infoUsuario && usuarioActivo) {
  infoUsuario.innerHTML = `<span class="icono-blanco">👤</span> ${usuarioActivo.NombreUsuario} (${usuarioActivo.Rol})`;
}

async function cargarDashboard() {
  if (!esAdmin) return;
  try {
    const res = await fetch('/api/dashboard');
    if (!res.ok) return;
    const data = await res.json();

    document.getElementById('statIngresos').textContent = `S/ ${Number(data.IngresosMes).toFixed(2)}`;
    document.getElementById('statSocios').textContent = data.SociosActivos;
    document.getElementById('statAsistencias').textContent = data.AsistenciasHoy;
    document.getElementById('statAlertas').textContent = `${data.AlertasStock} prod.`;
  } catch (error) {
    console.error('Error cargando dashboard:', error);
  }
}

document.addEventListener('DOMContentLoaded', cargarDashboard);
