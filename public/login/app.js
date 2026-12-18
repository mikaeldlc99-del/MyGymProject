const formLogin = document.querySelector('form');
const inputCorreo = document.querySelector('input[type="email"]');
const inputPassword = document.querySelector('input[type="password"]');

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();

  const correo = inputCorreo.value.trim();
  const password = inputPassword.value.trim();

  if (!correo || !password) {
    alert('Por favor, completa todos los campos.');
    return;
  }

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo, password })
    });

    const data = await res.json();

    if (data.ok) {
      // Guardar sesión básica en el navegador y entrar al sistema
      localStorage.setItem('usuarioGym', JSON.stringify(data.usuario));
      window.location.href = '/socios';
    } else {
      alert(data.mensaje || 'Credenciales incorrectas');
    }
  } catch (error) {
    console.error(error);
    alert('Error de conexión con el servidor.');
  }
});
