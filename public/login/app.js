const formLogin = document.querySelector('form');
const inputUsuario = document.getElementById('usuario');
const inputClave = document.getElementById('clave');

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();

  const usuario = inputUsuario.value.trim();
  const clave = inputClave.value.trim();

  if (!usuario || !clave) {
    alert('Por favor, completa todos los campos.');
    return;
  }

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario, clave })
    });

    const data = await res.json();

    if (data.ok) {
      localStorage.setItem('usuarioGym', JSON.stringify(data.usuario));
      window.location.href = '/menu';
    } else {
      alert(data.mensaje || 'Usuario o contraseña incorrectos');
    }
  } catch (error) {
    console.error(error);
    alert('Error de conexión con el servidor.');
  }
});
