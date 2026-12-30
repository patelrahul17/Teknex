
import express from "express";
import { authenticateAdmin } from "../../middleware/adminAuthMiddleware.js";

import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";

const router = express.Router();

// All category APIs require Admin authentication
router.use(authenticateAdmin);

// CREATE CATEGORY
router.post("/", createCategory);

// GET ALL CATEGORIES
router.get("/", getAllCategories);

// GET CATEGORY BY ID
router.get("/:categoryId", getCategoryById);

// UPDATE CATEGORY
router.put("/:categoryId", updateCategory);

// DELETE CATEGORY
router.delete("/:categoryId", deleteCategory);

export default router;
