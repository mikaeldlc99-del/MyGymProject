const formLogin = document.getElementById("formLogin");
const inputUsuario = document.getElementById("usuario");
const inputClave = document.getElementById("clave");
const alertaLogin = document.getElementById("alertaLogin");

formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();

  const usuario = inputUsuario.value.trim();
  const clave = inputClave.value.trim();

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario, clave }),
    });

    const data = await res.json();

    if (data.ok) {
      localStorage.setItem("tokenGym", data.token);
      localStorage.setItem("usuarioGym", JSON.stringify(data.usuario));

      window.location.href = "/menu";
    } else {
      alertaLogin.textContent =
        data.mensaje || "Usuario o contraseña incorrectos.";
      alertaLogin.style.display = "block";
    }
  } catch (error) {
    console.error(error);
    alertaLogin.textContent = "Error de conexión con el servidor.";
    alertaLogin.style.display = "block";
  }
});
