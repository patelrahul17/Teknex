
import pool from "../../config/db.js";

const ALLOWED_STATUSES = ["ACTIVE", "INACTIVE"];

// CREATE CATEGORY
export const createCategory = async (req, res) => {
  try {
    const { name, status = "ACTIVE" } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const categoryName = name.trim();
    const categoryStatus = String(status).trim().toUpperCase();

    if (!ALLOWED_STATUSES.includes(categoryStatus)) {
      return res.status(400).json({
        success: false,
        message: "Category status must be ACTIVE or INACTIVE.",
      });
    }

    const [existing] = await pool.execute(
      "SELECT id FROM categories WHERE name = ? LIMIT 1",
      [categoryName]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Category already exists.",
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO categories (name, status)
       VALUES (?, ?)`,
      [categoryName, categoryStatus]
    );

    const [categories] = await pool.execute(
      `SELECT id, name, status, created_at, updated_at
       FROM categories
       WHERE id = ?
       LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: "Category created successfully.",
      category: categories[0],
    });
  } catch (error) {
    console.error("Create category error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create category.",
    });
  }
};

// GET ALL CATEGORIES
export const getAllCategories = async (req, res) => {
  try {
    const [categories] = await pool.execute(
      `SELECT id, name, status, created_at, updated_at
       FROM categories
       ORDER BY name ASC`
    );

    return res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    console.error("Get categories error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch categories.",
    });
  }
};

// GET CATEGORY BY ID
export const getCategoryById = async (req, res) => {
  try {
    const { categoryId } = req.params;

    const [categories] = await pool.execute(
      `SELECT id, name, status, created_at, updated_at
       FROM categories
       WHERE id = ?
       LIMIT 1`,
      [categoryId]
    );

    if (categories.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    return res.status(200).json({
      success: true,
      category: categories[0],
    });
  } catch (error) {
    console.error("Get category error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch category.",
    });
  }
};

// UPDATE CATEGORY
export const updateCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { name, status = "ACTIVE" } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const categoryName = name.trim();
    const categoryStatus = String(status).trim().toUpperCase();

    if (!ALLOWED_STATUSES.includes(categoryStatus)) {
      return res.status(400).json({
        success: false,
        message: "Category status must be ACTIVE or INACTIVE.",
      });
    }

    const [existing] = await pool.execute(
      `SELECT id
       FROM categories
       WHERE name = ? AND id != ?
       LIMIT 1`,
      [categoryName, categoryId]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Another category already uses this name.",
      });
    }

    const [result] = await pool.execute(
      `UPDATE categories
       SET name = ?, status = ?
       WHERE id = ?`,
      [categoryName, categoryStatus, categoryId]
    );

    if (result.affectedRows === 0) {
      const [category] = await pool.execute(
        "SELECT id FROM categories WHERE id = ? LIMIT 1",
        [categoryId]
      );

      if (!category.length) {
        return res.status(404).json({
          success: false,
          message: "Category not found.",
        });
      }
    }

    const [categories] = await pool.execute(
      `SELECT id, name, status, created_at, updated_at
       FROM categories
       WHERE id = ?
       LIMIT 1`,
      [categoryId]
    );

    return res.status(200).json({
      success: true,
      message: "Category updated successfully.",
      category: categories[0],
    });
  } catch (error) {
    console.error("Update category error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update category.",
    });
  }
};

// DELETE CATEGORY
export const deleteCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    const [products] = await pool.execute(
      `SELECT id
       FROM products
       WHERE category_id = ?
       LIMIT 1`,
      [categoryId]
    );

    if (products.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete a category that has products.",
      });
    }

    const [result] = await pool.execute(
      "DELETE FROM categories WHERE id = ?",
      [categoryId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error) {
    console.error("Delete category error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete category.",
    });
  }
};
