import express from "express";

import {
  getVendorCategories,
  getVendorProducts,
  getVendorProductById,
} from "../controllers/catalogueController.js";

const router = express.Router();

router.get("/categories", getVendorCategories);
router.get("/products", getVendorProducts);
router.get("/products/:productId", getVendorProductById);

export default router;
