import express from "express";
import { authenticateAdmin } from "../../middleware/adminAuthMiddleware.js";
import { getStockMovements } from "../controllers/stockMovementController.js";

const router = express.Router();

router.use(authenticateAdmin);

router.get("/", getStockMovements);

export default router;
