import pool from "../../config/db.js";

// CREATE PRODUCT
export const createProduct = async (req, res) => {
  try {
    const {
      model_number,
      name,
      description,
      price,
      bulk_price,
      category_id,
      minimum_order_quantity,
      status,
    } = req.body;

    if (
      !model_number?.trim() ||
      !name?.trim() ||
      price === undefined ||
      !category_id ||
      !minimum_order_quantity
    ) {
      return res.status(400).json({
        success: false,
        message: "Model number, name, price, category and MOQ are required.",
      });
    }

    const standardPrice = Number(price);
    const bulkPrice =
      bulk_price === undefined || bulk_price === null || bulk_price === ""
        ? null
        : Number(bulk_price);
    const minimumOrder = Number(minimum_order_quantity);

    if (
      !Number.isFinite(standardPrice) ||
      standardPrice < 0 ||
      (bulkPrice !== null &&
        (!Number.isFinite(bulkPrice) || bulkPrice < 0)) ||
      !Number.isInteger(minimumOrder) ||
      minimumOrder < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter valid price and minimum order quantity.",
      });
    }

    const [existing] = await pool.execute(
      "SELECT id FROM products WHERE model_number = ? LIMIT 1",
      [model_number.trim()]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Model number already exists.",
      });
    }

    const [categories] = await pool.execute(
      "SELECT id FROM categories WHERE id = ? LIMIT 1",
      [category_id]
    );

    if (categories.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Selected category does not exist.",
      });
    }

    const imageUrl = req.file
      ? `/uploads/products/${req.file.filename}`
      : null;

    const [result] = await pool.execute(
      `INSERT INTO products
       (model_number, name, description, image_url, price, bulk_price,
        category_id, minimum_order_quantity, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        model_number.trim(),
        name.trim(),
        description?.trim() || null,
        imageUrl,
        standardPrice,
        bulkPrice,
        category_id,
        minimumOrder,
        status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Product created successfully.",
      productId: result.insertId,
    });
  } catch (error) {
    console.error("Create product error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create product.",
    });
  }
};

// GET ALL PRODUCTS
export const getAllProducts = async (req, res) => {
  try {
    const { search, category_id, status } = req.query;

    let sql = `
      SELECT
        p.id, p.model_number, p.name, p.description, p.image_url,
        p.price, p.bulk_price, p.category_id,
        p.minimum_order_quantity, p.status,
        p.created_at, p.updated_at,
        c.name AS category_name
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE 1 = 1
    `;

    const values = [];

    if (search?.trim()) {
      const searchValue = `%${search.trim()}%`;
      sql += ` AND (p.name LIKE ? OR p.model_number LIKE ?)`;
      values.push(searchValue, searchValue);
    }

    if (category_id) {
      sql += " AND p.category_id = ?";
      values.push(category_id);
    }

    if (status) {
      const normalizedStatus = status.toUpperCase();

      if (!["ACTIVE", "INACTIVE"].includes(normalizedStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product status.",
        });
      }

      sql += " AND p.status = ?";
      values.push(normalizedStatus);
    }

    sql += " ORDER BY p.created_at DESC";

    const [products] = await pool.execute(sql, values);

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get products error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch products.",
    });
  }
};

// GET PRODUCT BY ID
export const getProductById = async (req, res) => {
  try {
    const [products] = await pool.execute(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?
       LIMIT 1`,
      [req.params.productId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      product: products[0],
    });
  } catch (error) {
    console.error("Get product error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch product.",
    });
  }
};

// UPDATE PRODUCT
export const updateProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    const {
      model_number,
      name,
      description,
      price,
      bulk_price,
      category_id,
      minimum_order_quantity,
      status,
    } = req.body;

    if (
      !model_number?.trim() ||
      !name?.trim() ||
      price === undefined ||
      !category_id ||
      !minimum_order_quantity
    ) {
      return res.status(400).json({
        success: false,
        message: "Required product fields are missing.",
      });
    }

    const standardPrice = Number(price);
    const bulkPrice =
      bulk_price === undefined || bulk_price === null || bulk_price === ""
        ? null
        : Number(bulk_price);
    const minimumOrder = Number(minimum_order_quantity);

    if (
      !Number.isFinite(standardPrice) ||
      standardPrice < 0 ||
      (bulkPrice !== null &&
        (!Number.isFinite(bulkPrice) || bulkPrice < 0)) ||
      !Number.isInteger(minimumOrder) ||
      minimumOrder < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter valid price and minimum order quantity.",
      });
    }

    const [duplicate] = await pool.execute(
      "SELECT id FROM products WHERE model_number = ? AND id != ? LIMIT 1",
      [model_number.trim(), productId]
    );

    if (duplicate.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Model number already exists.",
      });
    }

    const [categories] = await pool.execute(
      "SELECT id FROM categories WHERE id = ? LIMIT 1",
      [category_id]
    );

    if (categories.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Selected category does not exist.",
      });
    }

    const [existing] = await pool.execute(
      "SELECT image_url FROM products WHERE id = ? LIMIT 1",
      [productId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const imageUrl = req.file
      ? `/uploads/products/${req.file.filename}`
      : existing[0].image_url;

    const [result] = await pool.execute(
      `UPDATE products SET
        model_number = ?, name = ?, description = ?, image_url = ?,
        price = ?, bulk_price = ?, category_id = ?,
        minimum_order_quantity = ?, status = ?
       WHERE id = ?`,
      [
        model_number.trim(),
        name.trim(),
        description?.trim() || null,
        imageUrl,
        standardPrice,
        bulkPrice,
        category_id,
        minimumOrder,
        status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
        productId,
      ]
    );

    return res.status(200).json({
      success: true,
      message: "Product updated successfully.",
    });
  } catch (error) {
    console.error("Update product error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update product.",
    });
  }
};

// DELETE PRODUCT
export const deleteProduct = async (req, res) => {
  try {
    const [result] = await pool.execute(
      "DELETE FROM products WHERE id = ?",
      [req.params.productId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete product. Check whether inventory or orders reference it.",
    });
  }
};
