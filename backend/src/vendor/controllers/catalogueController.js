import pool from "../../config/db.js";

// GET ACTIVE CATEGORIES
export const getVendorCategories = async (req, res) => {
  try {
    const [categories] = await pool.execute(
      `SELECT id, name, description
       FROM categories
       ORDER BY name ASC`
    );

    return res.status(200).json({
      success: true,
      categories,
    });
  } catch (error) {
    console.error("Vendor categories error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch categories.",
    });
  }
};

// GET ACTIVE PRODUCT CATALOGUE
export const getVendorProducts = async (req, res) => {
  try {
    const { search, category_id } = req.query;

    let sql = `
      SELECT
        p.id,
        p.model_number,
        p.name,
        p.description,
        p.image_url,
        p.price,
        p.bulk_price,
        p.category_id,
        p.minimum_order_quantity,
        c.name AS category_name
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.status = 'ACTIVE'
    `;

    const values = [];

    if (search?.trim()) {
      const value = `%${search.trim()}%`;
      sql += " AND (p.name LIKE ? OR p.model_number LIKE ?)";
      values.push(value, value);
    }

    if (category_id) {
      sql += " AND p.category_id = ?";
      values.push(category_id);
    }

    sql += " ORDER BY p.name ASC";

    const [products] = await pool.execute(sql, values);

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Vendor catalogue error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch products.",
    });
  }
};

// GET PRODUCT DETAILS
export const getVendorProductById = async (req, res) => {
  try {
    const [products] = await pool.execute(
      `SELECT
        p.id, p.model_number, p.name, p.description,
        p.image_url, p.price, p.bulk_price,
        p.category_id, p.minimum_order_quantity,
        c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ? AND p.status = 'ACTIVE'
       LIMIT 1`,
      [req.params.productId]
    );

    if (!products.length) {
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
    console.error("Vendor product details error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch product details.",
    });
  }
};
