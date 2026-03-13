async function checkSession() {
  try {
    const response = await fetch("/api/sessions/current", {
      credentials: "include",
    });

    if (response.status === 401) {
      const data = await response.json();
      if (
        confirm(
          `Sesión expirada: ${data.message}\n\n¿Desea ir a la página de login?`,
        )
      ) {
        window.location.href = "/";
      }
      return false;
    }
    return true;
  } catch (error) {
    console.error("Error verificando sesión:", error);
    return false;
  }
}

// Checkeo periódico de sesión
let sessionCheckInterval;

function startSessionChecker() {
  if (sessionCheckInterval) clearInterval(sessionCheckInterval);
  sessionCheckInterval = setInterval(
    async () => {
      const isValid = await checkSession();
      if (!isValid) {
        clearInterval(sessionCheckInterval);
      }
    },
    5 * 60 * 1000,
  );
}

async function addToCart(pid) {
  // Verificar sesión antes de operar
  const sessionValid = await checkSession();
  if (!sessionValid) return;

  let cartId = localStorage.getItem("cartId");

  if (!cartId) {
    // Intentar obtener cartId del usuario actual
    try {
      const userResponse = await fetch("/api/sessions/current", {
        credentials: "include",
      });

      if (userResponse.ok) {
        const userData = await userResponse.json();
        cartId = userData.user.cart;
      }
    } catch (error) {
      console.error("Error obteniendo usuario:", error);
    }

    // Si no tiene carrito asignado, crear uno nuevo y asociarlo al usuario
    if (!cartId) {
      const createCartResponse = await fetch("/api/carts", {
        method: "POST",
        credentials: "include",
      });

      const createCart = await createCartResponse.json();

      if (createCart.status === "error") {
        return alert(createCart.message);
      }

      cartId = createCart.payload._id;

      // Asociar el carrito al usuario en la BD
      const userResponse2 = await fetch("/api/sessions/current", {
        credentials: "include",
      });
      if (userResponse2.ok) {
        const userData2 = await userResponse2.json();
        await fetch(`/api/sessions/update-user/${userData2.user.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cart: cartId }),
        });
      }
    }

    localStorage.setItem("cartId", cartId);
  }

  const addProductResponse = await fetch(
    `/api/carts/${cartId}/product/${pid}`,
    {
      method: "POST",
      credentials: "include",
    },
  );

  const addProduct = await addProductResponse.json();

  if (addProduct.status === "error") {
    return alert(addProduct.message);
  }

  showButtonCart();
  alert("Producto añadido satisfactoriamente!");
}

function showButtonCart() {
  const cartId = localStorage.getItem("cartId");
  if (cartId) {
    fetch(`/api/carts/${cartId}`, {
      credentials: "include",
    })
      .then((response) => {
        if (response.ok) {
          const cartButton = document.querySelector("#button-cart");
          const cartView = document.querySelector(".view-cart");
          if (cartButton) {
            cartButton.setAttribute("href", `/cart/${cartId}`);
          }
          if (cartView) {
            cartView.style.display = "block";
          }
        } else {
          localStorage.removeItem("cartId");
          console.log("Carrito no encontrado, limpiando localStorage");
        }
      })
      .catch((error) => {
        console.error("Error verificando carrito:", error);
        localStorage.removeItem("cartId");
      });
  }
}

// Finalizar compra

async function purchaseCart(cid) {
  const sessionValid = await checkSession();
  if (!sessionValid) return;

  if (!confirm("¿Deseas finalizar la compra?")) return;

  try {
    const response = await fetch(`/api/carts/${cid}/purchase`, {
      method: "POST",
      credentials: "include",
    });

    const data = await response.json();

    if (data.status === "error") {
      return alert(data.message);
    }

    let message = "";

    if (data.payload.ticket) {
      message += `¡Compra realizada exitosamente!\n`;
      message += `Código de ticket: ${data.payload.ticket.code}\n`;
      message += `Total: $${data.payload.ticket.amount}\n`;
    }

    if (data.payload.notProcessed && data.payload.notProcessed.length > 0) {
      message += `\nAlgunos productos no pudieron procesarse por falta de stock y permanecen en el carrito.`;
    }

    alert(message);
    window.location.reload();
  } catch (error) {
    console.error("Error en la compra:", error);
    alert("Error al procesar la compra");
  }
}

async function logout() {
  try {
    const response = await fetch("/api/sessions/logout", {
      method: "POST",
      credentials: "include",
    });

    if (response.ok) {
      if (sessionCheckInterval) clearInterval(sessionCheckInterval);

      localStorage.removeItem("cartId");
      localStorage.removeItem("jwt_token");

      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("auth_channel");
        channel.postMessage({ type: "logout" });
        channel.close();
      }

      window.location.href = "/";
    }
  } catch (error) {
    console.error("Error en logout:", error);
  }
}

// Sincronizar logout entre pestañas
if (typeof BroadcastChannel !== "undefined") {
  const authChannel = new BroadcastChannel("auth_channel");
  authChannel.onmessage = (event) => {
    if (event.data.type === "logout") {
      if (sessionCheckInterval) clearInterval(sessionCheckInterval);
      window.location.href = "/";
    }
  };
}

document.addEventListener("DOMContentLoaded", () => {
  setTimeout(startSessionChecker, 2000);
  document.addEventListener("click", async (e) => {
    if (
      e.target.id === "button-cart" ||
      (e.target.onclick && e.target.onclick.toString().includes("addToCart"))
    ) {
      await checkSession();
    }
  });
});

// Al cargar la página, restaurar cartId desde la BD si el usuario ya tiene carrito
async function restoreCartId() {
  if (!localStorage.getItem("cartId")) {
    try {
      const res = await fetch("/api/sessions/current", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user && data.user.cart) {
          localStorage.setItem("cartId", data.user.cart);
        }
      }
    } catch (e) {}
  }
  showButtonCart();
}

restoreCartId();
