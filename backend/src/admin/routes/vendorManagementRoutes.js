import express from "express";

import { authenticateAdmin } from "../../middleware/adminAuthMiddleware.js";

import {
  createVendor,
  getAllVendors,
  getVendorById,
  updateVendor,
  approveVendor,
  rejectVendor,
  blockVendor,
} from "../controllers/vendorManagementController.js";

const router = express.Router();

router.use(authenticateAdmin);

router.post("/", createVendor);
router.get("/", getAllVendors);

router.get("/:vendorId", getVendorById);
router.put("/:vendorId", updateVendor);

router.patch("/:vendorId/approve", approveVendor);
router.patch("/:vendorId/reject", rejectVendor);
router.patch("/:vendorId/block", blockVendor);

export default router;
