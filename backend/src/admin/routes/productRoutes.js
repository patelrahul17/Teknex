import express from "express";
import { authenticateAdmin } from "../../middleware/adminAuthMiddleware.js";
import productUpload from "../../middleware/productUploadMiddleware.js";

import {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";

const router = express.Router();

router.use(authenticateAdmin);

router.post("/", productUpload.single("image"), createProduct);
router.get("/", getAllProducts);
router.get("/:productId", getProductById);
router.put("/:productId", productUpload.single("image"), updateProduct);
router.delete("/:productId", deleteProduct);

export default router;
