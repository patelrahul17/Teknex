
import express from "express";
import {
  refreshSession,
  logoutSession,
} from "../controllers/sessionController.js";

const router = express.Router();

router.post("/refresh", refreshSession);
router.post("/logout", logoutSession);

export default router;
