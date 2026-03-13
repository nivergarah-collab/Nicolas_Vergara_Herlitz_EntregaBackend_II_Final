import { Router } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import {
  generateToken,
  generateResetToken,
} from "../config/passport.config.js";
import { authenticateCurrent } from "../middlewares/auth.middleware.js";
import UserRepository from "../repositories/userRepository.js";
import CartRepository from "../repositories/cartRepository.js";
import { UserDTO } from "../dto/userDTO.js";
import { sendPasswordResetEmail } from "../services/emailService.js";

const router = Router();
const UserManager = new UserRepository();
const CartService = new CartRepository();

router.post("/register", (req, res, next) => {
  passport.authenticate(
    "register",
    { session: false },
    async (err, user, info) => {
      if (err) {
        return res.status(500).json({ status: "error", message: err.message });
      }
      if (!user) {
        return res.status(400).json({
          status: "error",
          message: info?.message || "Error en el registro",
        });
      }

      try {
        const newCart = await CartService.createCart();
        const updatedUser = await UserManager.updateUser(user._id, {
          cart: newCart._id,
        });

        const token = generateToken(updatedUser);

        res.cookie("tokens", token, {
          maxAge: 24 * 60 * 60 * 1000,
          httpOnly: true,
          secure: false,
        });

        const userDto = new UserDTO(updatedUser);

        res.status(201).json({
          status: "success",
          message: "Usuario registrado exitosamente",
          user: userDto,
          token,
        });
      } catch (error) {
        res.status(400).json({ status: "error", message: error.message });
      }
    },
  )(req, res, next);
});

router.post("/login", (req, res, next) => {
  passport.authenticate(
    "login",
    { session: false },
    async (err, user, info) => {
      if (err) {
        return res.status(500).json({ status: "error", message: err.message });
      }
      if (!user) {
        return res.status(400).json({
          status: "error",
          message: info?.message || "Credenciales inválidas",
        });
      }

      try {
        const token = generateToken(user);

        res.cookie("tokens", token, {
          maxAge: 24 * 60 * 60 * 1000,
          httpOnly: true,
          secure: false,
        });

        const userDto = new UserDTO(user);

        res.json({
          status: "success",
          message: "Login exitoso",
          user: userDto,
          token,
        });
      } catch (error) {
        res.status(400).json({ status: "error", message: error.message });
      }
    },
  )(req, res, next);
});

router.get("/current", (req, res, next) => {
  passport.authenticate(
    "current",
    { session: false },
    async (err, user, info) => {
      if (err) {
        return res.status(401).json({ status: "error", message: err.message });
      }
      if (!user) {
        return res.status(401).json({
          status: "error",
          message: info?.message || "Usuario no autenticado",
        });
      }

      try {
        const fullUser = await UserManager.getUserByID(user._id);
        if (!fullUser) {
          return res
            .status(401)
            .json({ status: "error", message: "Usuario no autenticado" });
        }

        const userDto = new UserDTO(fullUser);

        return res.json({
          status: "success",
          user: userDto,
        });
      } catch (e) {
        return res
          .status(500)
          .json({ status: "error", message: "Error interno" });
      }
    },
  )(req, res, next);
});

router.post("/logout", (req, res) => {
  const token = req.cookies.tokens;
  let userId = null;

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      userId = decoded.id;
    } catch (e) {
      // Token inválido o expirado, continuar con logout
    }
  }

  res.clearCookie("tokens");
  res.json({ status: "success", message: "Sesión cerrada" });
});

// nuevo bloque: Recuperación de contraseña

router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    const user = await UserManager.getUserByEmail(email);

    if (!user) {
      return res.json({
        status: "success",
        message:
          "Si el email existe en nuestro sistema, recibirás un correo para restablecer tu contraseña",
      });
    }

    const resetToken = generateResetToken(user);
    await sendPasswordResetEmail(email, resetToken);

    res.json({
      status: "success",
      message:
        "Si el email existe en nuestro sistema, recibirás un correo para restablecer tu contraseña",
    });
  } catch (error) {
    res
      .status(500)
      .json({ status: "error", message: "Error al procesar la solicitud" });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body;

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "tunSecreto");
    const user = await UserManager.getUserByID(decoded.id);

    if (!user) {
      return res
        .status(400)
        .json({ status: "error", message: "Token inválido" });
    }

    const isSamePassword = bcrypt.compareSync(password, user.password);
    if (isSamePassword) {
      return res.status(400).json({
        status: "error",
        message: "La nueva contraseña no puede ser igual a la anterior",
      });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    await UserManager.updateUser(user._id, { password: hashedPassword });

    res.json({
      status: "success",
      message: "Contraseña actualizada correctamente",
    });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(400).json({
        status: "error",
        message: "El enlace ha expirado. Solicita uno nuevo.",
      });
    }
    res.status(400).json({
      status: "error",
      message: "Token inválido o error en la solicitud",
    });
  }
});

// Ruta de desarrollo: actualizar usuario (parcial) con PUT — no requiere auth
router.put("/update-user/:uid", async (req, res) => {
  try {
    const { uid } = req.params;
    const updates = req.body;

    if (!updates || Object.keys(updates).length === 0) {
      return res
        .status(400)
        .json({ status: "error", message: "No hay campos para actualizar" });
    }

    if ("password" in updates) {
      const hashed = bcrypt.hashSync(String(updates.password), 10);
      updates.password = hashed;
    }

    const existingUser = await UserManager.getUserByID(uid);
    if (!existingUser) {
      return res
        .status(404)
        .json({ status: "error", message: "Usuario no encontrado" });
    }

    const updated = await UserManager.updateUser(uid, updates);
    const userDto = new UserDTO(updated);

    res.json({
      status: "success",
      message: "Usuario actualizado",
      user: userDto,
    });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message });
  }
});

router.delete("/user/:uid", async (req, res) => {
  try {
    const user = await UserManager.deleteUser(req.params.uid);
    res.json({
      status: "success",
      message: "Usuario eliminado",
      payload: user,
    });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message });
  }
});

router.get("/users", async (req, res) => {
  try {
    const users = await UserManager.getAllUsers();
    res.json({ status: "success", payload: users });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message });
  }
});

export default router;
