function saveToken(token) {
  localStorage.setItem("jwt_token", token);
}

function getToken() {
  return localStorage.getItem("jwt_token");
}

function removeToken() {
  localStorage.removeItem("jwt_token");
}

// funciones globales
window.saveToken = saveToken;
window.getToken = getToken;
window.removeToken = removeToken;

document.addEventListener("DOMContentLoaded", () => {
  // Manejo del formulario de login
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = document.getElementById("email").value;
      const password = document.getElementById("password").value;

      try {
        const res = await fetch("/api/sessions/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();

        if (res.ok && data.token) {
          saveToken(data.token);

          if (data.user && data.user.role === "admin") {
            window.location.href = "/realtimeproducts";
          } else {
            window.location.href = "/products";
          }
        } else {
          alert(data.message || "Error al loguearse");
        }
      } catch (err) {
        alert("Error de red");
      }
    });
  }

  // Manejo del formulario de registro
  const registerForm = document.getElementById("register-form");
  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const first_name = document.getElementById("first_name").value;
      const last_name = document.getElementById("last_name").value;
      const email = document.getElementById("email").value;
      const age = document.getElementById("age").value;
      const password = document.getElementById("password").value;

      try {
        const res = await fetch("/api/sessions/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ first_name, last_name, email, age, password }),
        });

        const data = await res.json();

        if (res.ok && data.token) {
          saveToken(data.token);

          window.location.href = "/products";
        } else {
          alert(data.message || "Error en registro");
        }
      } catch (err) {
        alert("Error de red");
      }
    });
  }

  // Manejo del formulario de recuperación de contraseña

  const forgotForm = document.getElementById("forgot-password-form");
  if (forgotForm) {
    forgotForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = document.getElementById("email").value;
      const messageDiv = document.getElementById("forgot-message");

      try {
        const res = await fetch("/api/sessions/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });

        const data = await res.json();
        messageDiv.textContent = data.message;
        messageDiv.style.color = res.ok ? "#1da81d" : "#d51515";
      } catch (err) {
        messageDiv.textContent = "Error de red";
        messageDiv.style.color = "#d51515";
      }
    });
  }

  // Manejo del formulario de restablecer contraseña

  const resetForm = document.getElementById("reset-password-form");
  if (resetForm) {
    resetForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const token = document.getElementById("reset-token").value;
      const password = document.getElementById("new-password").value;
      const confirmPassword = document.getElementById("confirm-password").value;
      const messageDiv = document.getElementById("reset-message");

      if (password !== confirmPassword) {
        messageDiv.textContent = "Las contraseñas no coinciden";
        messageDiv.style.color = "#d51515";
        return;
      }

      try {
        const res = await fetch("/api/sessions/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, password }),
        });

        const data = await res.json();
        messageDiv.textContent = data.message;
        messageDiv.style.color = res.ok ? "#1da81d" : "#d51515";

        if (res.ok) {
          setTimeout(() => {
            window.location.href = "/login";
          }, 2000);
        }
      } catch (err) {
        messageDiv.textContent = "Error de red";
        messageDiv.style.color = "#d51515";
      }
    });
  }
});
