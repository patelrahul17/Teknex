import express from "express";
import { authenticateAdmin } from "../../middleware/adminAuthMiddleware.js";

import {
  getAllOrderHistory,
  getOrderHistoryById,
} from "../controllers/orderHistoryController.js";

const router = express.Router();

router.use(authenticateAdmin);

router.get("/", getAllOrderHistory);
router.get("/:orderId", getOrderHistoryById);

export default router;
