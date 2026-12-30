import express from "express";
import { authenticateVendor } from "../../middleware/vendorAuthMiddleware.js";

import {
  getVendorProfile,
  updateVendorProfile,
} from "../controllers/vendorProfileController.js";

const router = express.Router();

router.use(authenticateVendor);

router.get("/", getVendorProfile);
router.put("/", updateVendorProfile);

export default router;
