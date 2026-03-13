import { Router } from "express";
import ProductRepository from "../repositories/productRepository.js";
import CartRepository from "../repositories/cartRepository.js";
import TicketRepository from "../repositories/ticketRepository.js";
import {
  authenticateCurrent,
  authorize,
} from "../middlewares/auth.middleware.js";

const router = Router();
const ProductService = new ProductRepository();
const CartService = new CartRepository();
const TicketService = new TicketRepository();

router.get("/", async (req, res) => {
  const result = await CartService.getAllCarts();
  res.send({ status: "success", payload: result });
});

router.get("/:cid", async (req, res) => {
  try {
    const result = await CartService.getProductsFromCartByID(req.params.cid);
    res.send({ status: "success", payload: result });
  } catch (error) {
    res.status(400).send({ status: "error", message: error.message });
  }
});

router.post("/", authenticateCurrent, authorize("user"), async (req, res) => {
  try {
    const result = await CartService.createCart();
    res.send({ status: "success", payload: result });
  } catch (error) {
    res.status(400).send({ status: "error", message: error.message });
  }
});

router.post(
  "/:cid/product/:pid",
  authenticateCurrent,
  authorize("user"),
  async (req, res) => {
    try {
      const result = await CartService.addProductByID(
        req.params.cid,
        req.params.pid,
      );
      res.send({ status: "success", payload: result });
    } catch (error) {
      res.status(400).send({ status: "error", message: error.message });
    }
  },
);

router.delete(
  "/:cid/product/:pid",
  authenticateCurrent,
  authorize("user"),
  async (req, res) => {
    try {
      const result = await CartService.deleteProductByID(
        req.params.cid,
        req.params.pid,
      );
      res.send({ status: "success", payload: result });
    } catch (error) {
      res.status(400).send({ status: "error", message: error.message });
    }
  },
);

router.put(
  "/:cid",
  authenticateCurrent,
  authorize("user"),
  async (req, res) => {
    try {
      const result = await CartService.updateAllProducts(
        req.params.cid,
        req.body.products,
      );
      res.send({ status: "success", payload: result });
    } catch (error) {
      res.status(400).send({ status: "error", message: error.message });
    }
  },
);

router.put(
  "/:cid/product/:pid",
  authenticateCurrent,
  authorize("user"),
  async (req, res) => {
    try {
      const result = await CartService.updateProductByID(
        req.params.cid,
        req.params.pid,
        req.body.quantity,
      );
      res.send({ status: "success", payload: result });
    } catch (error) {
      res.status(400).send({ status: "error", message: error.message });
    }
  },
);

router.delete(
  "/:cid",
  authenticateCurrent,
  authorize("user"),
  async (req, res) => {
    try {
      const result = await CartService.deleteAllProducts(req.params.cid);
      res.send({ status: "success", payload: result });
    } catch (error) {
      res.status(400).send({ status: "error", message: error.message });
    }
  },
);

router.post(
  "/:cid/purchase",
  authenticateCurrent,
  authorize("user"),
  async (req, res) => {
    try {
      const cid = req.params.cid;
      const userEmail = req.user.email;

      const cart = await CartService.getProductsFromCartByID(cid);

      if (!cart.products || cart.products.length === 0) {
        return res
          .status(400)
          .json({ status: "error", message: "El carrito está vacío" });
      }

      let totalAmount = 0;
      const processedProducts = [];
      const notProcessedProducts = [];

      for (const item of cart.products) {
        const product = item.product;

        if (product.stock >= item.quantity) {
          totalAmount += product.price * item.quantity;
          processedProducts.push(item);

          await ProductService.updateProduct(product._id, {
            stock: product.stock - item.quantity,
          });

          notProcessedProducts.push(item);
        }
      }

      let ticket = null;
      if (processedProducts.length > 0) {
        ticket = await TicketService.createTicket({
          amount: totalAmount,
          purchaser: userEmail,
        });
      }

      if (notProcessedProducts.length > 0) {
        const remainingProducts = notProcessedProducts.map((item) => ({
          product: item.product._id,
          quantity: item.quantity,
        }));
        await CartService.updateAllProducts(cid, remainingProducts);
      } else {
        await CartService.deleteAllProducts(cid);
      }

      res.json({
        status: "success",
        payload: {
          ticket,
          notProcessed: notProcessedProducts.map((item) => item.product._id),
        },
      });
    } catch (error) {
      res.status(400).json({ status: "error", message: error.message });
    }
  },
);

// Ruta provisional para eliminar carritos completos en desarrollo
router.delete("/:cid/CompleteCart", async (req, res) => {
  try {
    const result = await CartService.deleteCartByID(req.params.cid);
    res.send({ status: "success", payload: result });
  } catch (error) {
    res.status(400).send({ status: "error", message: error.message });
  }
});

export default router;
