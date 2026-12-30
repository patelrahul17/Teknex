
import pool from "../../config/db.js";

// GET ALL ORDER HISTORY
export const getAllOrderHistory = async (req, res) => {
  try {
    const { search, status } = req.query;

    let sql = `
      SELECT
        h.id,
        h.order_id,
        o.order_number,
        o.customer_name,
        v.name AS vendor_name,
        h.previous_status,
        h.new_status,
        h.reason,
        h.updated_by_admin_id,
        a.name AS admin_name,
        h.created_at
      FROM order_status_history h
      INNER JOIN orders o ON o.id = h.order_id
      LEFT JOIN vendors v ON v.id = o.vendor_id
      LEFT JOIN admins a ON a.id = h.updated_by_admin_id
      WHERE 1 = 1
    `;

    const values = [];

    if (status) {
      sql += " AND h.new_status = ?";
      values.push(status.toUpperCase());
    }

    if (search?.trim()) {
      const value = `%${search.trim()}%`;

      sql += `
        AND (
          o.order_number LIKE ?
          OR o.customer_name LIKE ?
          OR o.customer_email LIKE ?
          OR v.name LIKE ?
          OR a.name LIKE ?
        )
      `;

      values.push(value, value, value, value, value);
    }

    sql += " ORDER BY h.created_at DESC, h.id DESC";

    const [history] = await pool.execute(sql, values);

    return res.status(200).json({
      success: true,
      count: history.length,
      history,
    });
  } catch (error) {
    console.error("Get order history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch order history.",
    });
  }
};

// GET COMPLETE ORDER DETAILS AND HISTORY
export const getOrderHistoryById = async (req, res) => {
  try {
    const { orderId } = req.params;

    // 1. Get order and vendor details
    const [orders] = await pool.execute(
      `
        SELECT
          o.id,
          o.order_number,
          o.vendor_id,
          v.name AS vendor_name,
          v.email AS vendor_email,
          v.phone AS vendor_phone,
          v.address AS vendor_address,
          o.customer_name,
          o.customer_email,
          o.customer_phone,
          o.customer_address,
          o.total_items,
          o.subtotal,
          o.total_amount,
          o.status,
          o.created_at,
          o.updated_at
        FROM orders o
        LEFT JOIN vendors v ON v.id = o.vendor_id
        WHERE o.id = ?
        LIMIT 1
      `,
      [orderId]
    );

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orders[0];

    // 2. Get ordered products and pricing details
    const [items] = await pool.execute(
      `
        SELECT
          oi.id,
          oi.product_id,
          oi.model_number,
          oi.product_name,
          oi.quantity,
          oi.accepted_quantity,
          oi.unit_price,
          oi.line_total,
          oi.pricing_type,
          p.price AS original_unit_price,
          p.bulk_price
        FROM order_items oi
        LEFT JOIN products p ON p.id = oi.product_id
        WHERE oi.order_id = ?
        ORDER BY oi.id ASC
      `,
      [orderId]
    );

    // 3. Get complete order status timeline
    const [history] = await pool.execute(
      `
        SELECT
          h.id,
          h.order_id,
          h.previous_status,
          h.new_status,
          h.reason,
          h.updated_by_admin_id,
          a.name AS admin_name,
          h.created_at
        FROM order_status_history h
        LEFT JOIN admins a ON a.id = h.updated_by_admin_id
        WHERE h.order_id = ?
        ORDER BY h.created_at ASC, h.id ASC
      `,
      [orderId]
    );

    return res.status(200).json({
      success: true,
      order,
      items,
      history,
    });
  } catch (error) {
    console.error("Get complete order details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch order details.",
    });
  }
};
