
import pool from "../../config/db.js";

// GET INVENTORY
export const getInventory = async (req, res) => {
  try {
    const { search, lowStock } = req.query;

    let sql = `
      SELECT
        i.product_id,
        p.model_number,
        p.name AS product_name,
        p.image_url,
        i.available_stock,
        i.minimum_stock,
        CASE
          WHEN i.available_stock <= i.minimum_stock THEN 1
          ELSE 0
        END AS is_low_stock
      FROM inventory i
      INNER JOIN products p ON p.id = i.product_id
      WHERE 1 = 1
    `;

    const values = [];

    if (search?.trim()) {
      const searchValue = `%${search.trim()}%`;

      sql += ` AND (
        p.name LIKE ?
        OR p.model_number LIKE ?
      )`;

      values.push(searchValue, searchValue);
    }

    if (lowStock === "true") {
      sql += " AND i.available_stock <= i.minimum_stock";
    }

    sql += " ORDER BY p.name ASC";

    const [inventory] = await pool.execute(sql, values);

    return res.status(200).json({
      success: true,
      count: inventory.length,
      inventory,
    });
  } catch (error) {
    console.error("Get inventory error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch inventory.",
    });
  }
};

// GET INVENTORY BY PRODUCT ID
export const getInventoryByProduct = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT
        i.product_id,
        p.model_number,
        p.name AS product_name,
        i.available_stock,
        i.minimum_stock
       FROM inventory i
       INNER JOIN products p ON p.id = i.product_id
       WHERE i.product_id = ?
       LIMIT 1`,
      [req.params.productId]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Inventory record not found.",
      });
    }

    return res.status(200).json({
      success: true,
      inventory: rows[0],
    });
  } catch (error) {
    console.error("Get inventory item error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch inventory item.",
    });
  }
};

// UPDATE STOCK AND RECORD MOVEMENT
export const updateStock = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { productId } = req.params;
    const { movement_type, quantity, minimum_stock, note } = req.body;

    const allowedTypes = ["ADD", "REMOVE", "SET"];
    const movementType = movement_type?.toUpperCase();

    if (!allowedTypes.includes(movementType)) {
      return res.status(400).json({
        success: false,
        message: "Movement type must be ADD, REMOVE or SET.",
      });
    }

    const amount = Number(quantity);

    if (!Number.isInteger(amount) || amount < 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a non-negative integer.",
      });
    }

    if (movementType !== "SET" && amount < 1) {
      return res.status(400).json({
        success: false,
        message: "ADD and REMOVE quantities must be greater than zero.",
      });
    }

    if (
      minimum_stock !== undefined &&
      (!Number.isInteger(Number(minimum_stock)) ||
        Number(minimum_stock) < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum stock must be a non-negative integer.",
      });
    }

    await connection.beginTransaction();

    const [products] = await connection.execute(
      "SELECT id FROM products WHERE id = ? LIMIT 1",
      [productId]
    );

    if (!products.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const [rows] = await connection.execute(
      `SELECT available_stock, minimum_stock
       FROM inventory
       WHERE product_id = ?
       FOR UPDATE`,
      [productId]
    );

    const previousStock = rows.length
      ? Number(rows[0].available_stock)
      : 0;

    const currentMinimum = rows.length
      ? Number(rows[0].minimum_stock)
      : 0;

    let newStock = previousStock;

    if (movementType === "ADD") {
      newStock += amount;
    } else if (movementType === "REMOVE") {
      newStock -= amount;
    } else {
      newStock = amount;
    }

    if (newStock < 0) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message: "Insufficient stock. Stock cannot become negative.",
      });
    }

    const newMinimum =
      minimum_stock === undefined
        ? currentMinimum
        : Number(minimum_stock);

    if (rows.length) {
      await connection.execute(
        `UPDATE inventory
         SET available_stock = ?, minimum_stock = ?
         WHERE product_id = ?`,
        [newStock, newMinimum, productId]
      );
    } else {
      await connection.execute(
        `INSERT INTO inventory
         (product_id, available_stock, minimum_stock)
         VALUES (?, ?, ?)`,
        [productId, newStock, newMinimum]
      );
    }

    await connection.execute(
      `INSERT INTO stock_movements
       (
         product_id,
         movement_type,
         quantity,
         previous_stock,
         new_stock,
         note,
         created_by_admin_id
       )
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        productId,
        movementType,
        amount,
        previousStock,
        newStock,
        note?.trim() || null,
        req.admin.id,
      ]
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "Stock updated and movement recorded successfully.",
      inventory: {
        product_id: Number(productId),
        movement_type: movementType,
        quantity: amount,
        previous_stock: previousStock,
        new_stock: newStock,
        minimum_stock: newMinimum,
      },
    });
  } catch (error) {
    await connection.rollback();

    console.error("Update stock error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update inventory.",
    });
  } finally {
    connection.release();
  }
};
