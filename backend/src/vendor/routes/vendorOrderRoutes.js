import express from "express";
import { authenticateVendor } from "../../middleware/vendorAuthMiddleware.js";

import {
  placeOrder,
  getVendorOrders,
  getVendorOrderById,
} from "../controllers/vendorOrderController.js";

const router = express.Router();

router.use(authenticateVendor);

router.post("/", placeOrder);
router.get("/", getVendorOrders);
router.get("/:orderId", getVendorOrderById);

export default router;
