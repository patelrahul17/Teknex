import express from "express";
import { authenticateAdmin } from "../../middleware/adminAuthMiddleware.js";
import { getDashboardSummary } from "../controllers/dashboardController.js";

const router = express.Router();

router.use(authenticateAdmin);

router.get("/summary", getDashboardSummary);

export default router;
