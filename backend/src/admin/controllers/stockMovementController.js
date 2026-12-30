
import pool from "../../config/db.js";

// GET STOCK MOVEMENT HISTORY
export const getStockMovements = async (req, res) => {
  try {
    const { product_id, movement_type } = req.query;

    const allowedTypes = [
      "ADD",
      "REMOVE",
      "SET",
      "ORDER_DEDUCTION",
    ];

    let sql = `
      SELECT
        sm.id,
        sm.product_id,
        p.name AS product_name,
        p.model_number,
        sm.movement_type,
        sm.quantity,
        sm.previous_stock,
        sm.new_stock,
        sm.note,
        sm.created_by_admin_id,
        a.name AS admin_name,
        sm.created_at
      FROM stock_movements sm
      INNER JOIN products p ON p.id = sm.product_id
      LEFT JOIN admins a ON a.id = sm.created_by_admin_id
      WHERE 1 = 1
    `;

    const values = [];

    if (product_id) {
      sql += " AND sm.product_id = ?";
      values.push(product_id);
    }

    if (movement_type) {
      const type = movement_type.toUpperCase();

      if (!allowedTypes.includes(type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid movement type.",
        });
      }

      sql += " AND sm.movement_type = ?";
      values.push(type);
    }

    sql += " ORDER BY sm.created_at DESC";

    const [movements] = await pool.execute(sql, values);

    return res.status(200).json({
      success: true,
      count: movements.length,
      movements,
    });
  } catch (error) {
    console.error("Stock movement history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch stock movement history.",
    });
  }
};
