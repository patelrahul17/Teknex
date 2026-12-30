import express from "express";
import { authenticateAdmin } from "../../middleware/adminAuthMiddleware.js";

import {
  getInventory,
  getInventoryByProduct,
  updateStock,
} from "../controllers/inventoryController.js";

const router = express.Router();

router.use(authenticateAdmin);

router.get("/", getInventory);
router.get("/:productId", getInventoryByProduct);
router.put("/:productId", updateStock);

export default router;
