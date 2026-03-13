import { Router } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import ProductRepository from "../repositories/productRepository.js";
import CartRepository from "../repositories/cartRepository.js";

const router = Router();
const ProductService = new ProductRepository();
const CartService = new CartRepository();

router.get("/", (req, res, next) => {
  passport.authenticate("current", { session: false }, (err, user, info) => {
    if (err || !user) return res.redirect("/login");
    if (user.role === "admin") return res.redirect("/realtimeproducts");
    return res.redirect("/products");
  })(req, res, next);
});

router.get("/login", (req, res, next) => {
  passport.authenticate("current", { session: false }, (err, user, info) => {
    if (err || !user) {
      return res.render("login", { title: "Login", style: "index.css" });
    }
    if (user.role === "admin") return res.redirect("/realtimeproducts");
    return res.redirect("/products");
  })(req, res, next);
});

router.get("/register", (req, res, next) => {
  passport.authenticate("current", { session: false }, (err, user, info) => {
    if (err || !user) {
      return res.render("register", { title: "Registro", style: "index.css" });
    }
    if (user.role === "admin") return res.redirect("/realtimeproducts");
    return res.redirect("/products");
  })(req, res, next);
});

router.get("/forgot-password", (req, res) => {
  res.render("forgotPassword", {
    title: "Recuperar contraseña",
    style: "index.css",
  });
});

router.get("/reset-password/:token", (req, res) => {
  try {
    jwt.verify(req.params.token, process.env.JWT_SECRET || "tunSecreto");
    res.render("resetPassword", {
      title: "Restablecer contraseña",
      style: "index.css",
      token: req.params.token,
    });
  } catch (error) {
    res.render("notFound", {
      title: "Enlace inválido",
      style: "index.css",
      message:
        error.name === "TokenExpiredError"
          ? "El enlace ha expirado. Solicita uno nuevo."
          : "Enlace inválido",
    });
  }
});

router.get("/profile", (req, res, next) => {
  passport.authenticate("current", { session: false }, (err, user, info) => {
    if (err || !user) return res.redirect("/login");
    return res.render("profile", { title: "Perfil", style: "index.css" });
  })(req, res, next);
});

router.get("/products", (req, res, next) => {
  passport.authenticate(
    "current",
    { session: false },
    async (err, user, info) => {
      if (err || !user) return res.redirect("/login");
      if (user.role !== "user") {
        return res.status(403).render("notFound", {
          title: "Acceso denegado",
          style: "index.css",
          message: "No autorizado: permisos insuficientes",
        });
      }
      const products = await ProductService.getAllProducts(req.query);
      res.render("index", {
        title: "Productos",
        style: "index.css",
        products: JSON.parse(JSON.stringify(products.docs)),
        prevLink: {
          exist: products.prevLink ? true : false,
          link: products.prevLink,
        },
        nextLink: {
          exist: products.nextLink ? true : false,
          link: products.nextLink,
        },
      });
    },
  )(req, res, next);
});

router.get("/realtimeproducts", (req, res, next) => {
  passport.authenticate(
    "current",
    { session: false },
    async (err, user, info) => {
      if (err || !user) return res.redirect("/login");
      if (user.role !== "admin") {
        return res.status(403).render("notFound", {
          title: "Acceso denegado",
          style: "index.css",
          message: "No autorizado: permisos insuficientes",
        });
      }
      const products = await ProductService.getAllProducts(req.query);
      res.render("realTimeProducts", {
        title: "Productos",
        style: "index.css",
        products: JSON.parse(JSON.stringify(products.docs)),
      });
    },
  )(req, res, next);
});

router.get("/cart/:cid", async (req, res) => {
  try {
    const response = await CartService.getProductsFromCartByID(req.params.cid);
    res.render("cart", {
      title: "Carrito",
      style: "index.css",
      cartId: req.params.cid,
      products: JSON.parse(JSON.stringify(response.products)),
    });
  } catch (error) {
    console.error("Error al obtener carrito:", error.message);
    res.render("notFound", {
      title: "Carrito no encontrado",
      style: "index.css",
      message: "El carrito no existe o fue eliminado",
    });
  }
});

export default router;
