import express from "express";
import { authenticateAdmin } from "../../middleware/adminAuthMiddleware.js";

import {
  getSettings,
  updateSetting,
} from "../controllers/settingsController.js";

const router = express.Router();

router.use(authenticateAdmin);

router.get("/", getSettings);
router.put("/:settingKey", updateSetting);

export default router;
