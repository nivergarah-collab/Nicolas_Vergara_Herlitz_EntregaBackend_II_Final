import { Router } from "express";
import ProductRepository from "../repositories/productRepository.js";
import { uploader } from "../utils/multerUtil.js";
import {
  authenticateCurrent,
  authorize,
} from "../middlewares/auth.middleware.js";

const router = Router();
const ProductService = new ProductRepository();

router.get("/", async (req, res) => {
  const result = await ProductService.getAllProducts(req.query);
  res.send({ status: "success", payload: result });
});

router.get("/:pid", async (req, res) => {
  try {
    const result = await ProductService.getProductByID(req.params.pid);
    res.send({ status: "success", payload: result });
  } catch (error) {
    res.status(400).send({ status: "error", message: error.message });
  }
});

router.post(
  "/",
  // authenticateCurrent,
  // authorize("admin"), // Pendiente: Solo admin debe crear productos. Por ahora, solo admin puede acceder a '/realtimeproducts'.
  uploader.array("thumbnails", 3),
  async (req, res) => {
    if (req.files) {
      req.body.thumbnails = [];
      req.files.forEach((file) => {
        req.body.thumbnails.push(file.path);
      });
    }

    try {
      const result = await ProductService.createProduct(req.body);
      res.send({ status: "success", payload: result });
    } catch (error) {
      res.status(400).send({ status: "error", message: error.message });
    }
  },
);

router.put(
  "/:pid",
  authenticateCurrent,
  authorize("admin"),
  uploader.array("thumbnails", 3),
  async (req, res) => {
    if (req.files) {
      req.body.thumbnails = [];
      req.files.forEach((file) => {
        req.body.thumbnails.push(file.filename);
      });
    }

    try {
      const result = await ProductService.updateProduct(
        req.params.pid,
        req.body,
      );
      res.send({ status: "success", payload: result });
    } catch (error) {
      res.status(400).send({ status: "error", message: error.message });
    }
  },
);

router.delete(
  "/:pid",
  authenticateCurrent,
  authorize("admin"),
  async (req, res) => {
    try {
      const result = await ProductService.deleteProduct(req.params.pid);
      res.send({ status: "success", payload: result });
    } catch (error) {
      res.status(400).send({ status: "error", message: error.message });
    }
  },
);

export default router;
