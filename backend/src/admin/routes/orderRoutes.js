import express from "express";
import { authenticateAdmin } from "../../middleware/adminAuthMiddleware.js";

import {
  getAllOrders,
  getOrderById,
  updateOrderStatus,
} from "../controllers/orderController.js";

const router = express.Router();

router.use(authenticateAdmin);

router.get("/", getAllOrders);
router.get("/:orderId", getOrderById);
router.patch("/:orderId/status", updateOrderStatus);

export default router;
