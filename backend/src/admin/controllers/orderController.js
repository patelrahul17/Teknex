
import pool from "../../config/db.js";

// GET ALL ORDERS
export const getAllOrders = async (req, res) => {
  try {
    const { status, search } = req.query;

    let sql = `
      SELECT
        o.*,
        v.name AS vendor_name,
        v.email AS vendor_email
      FROM orders o
      INNER JOIN vendors v ON v.id = o.vendor_id
      WHERE 1 = 1
    `;

    const values = [];

    if (status) {
      const allowedStatuses = [
        "RECEIVED",
        "ACCEPTED",
        "REJECTED",
        "PACKED",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
      ];

      const normalizedStatus = status.toUpperCase();

      if (!allowedStatuses.includes(normalizedStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status.",
        });
      }

      sql += " AND o.status = ?";
      values.push(normalizedStatus);
    }

    if (search?.trim()) {
      const value = `%${search.trim()}%`;

      sql += ` AND (
        o.order_number LIKE ?
        OR o.customer_name LIKE ?
        OR v.name LIKE ?
      )`;

      values.push(value, value, value);
    }

    sql += " ORDER BY o.created_at DESC";

    const [orders] = await pool.execute(sql, values);

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch orders.",
    });
  }
};

// GET ORDER DETAILS
export const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    const [orders] = await pool.execute(
      `SELECT
        o.*,
        v.name AS vendor_name,
        v.email AS vendor_email
       FROM orders o
       INNER JOIN vendors v ON v.id = o.vendor_id
       WHERE o.id = ?
       LIMIT 1`,
      [orderId]
    );

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const [items] = await pool.execute(
      `SELECT
        oi.*,
        p.price AS original_unit_price,
        p.bulk_price
      FROM order_items oi
      LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = ?
      ORDER BY oi.id ASC`,
      [orderId]
    );

    const [history] = await pool.execute(
      `SELECT
        h.*,
        a.name AS admin_name
       FROM order_status_history h
       LEFT JOIN admins a ON a.id = h.updated_by_admin_id
       WHERE h.order_id = ?
       ORDER BY h.created_at ASC, h.id ASC`,
      [orderId]
    );

    return res.status(200).json({
      success: true,
      order: {
        ...orders[0],
        items,
        history,
      },
    });
  } catch (error) {
    console.error("Get order details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch order details.",
    });
  }
};

// UPDATE ORDER STATUS
export const updateOrderStatus = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { orderId } = req.params;
    const { status, reason, acceptedItems } = req.body;

    if (typeof status !== "string" || !status.trim()) {
      return res.status(400).json({
        success: false,
        message: "New order status is required.",
      });
    }

    const newStatus = status.trim().toUpperCase();

    const allowedTransitions = {
      RECEIVED: ["ACCEPTED", "REJECTED"],
      ACCEPTED: ["PACKED"],
      REJECTED: [],
      PACKED: ["OUT_FOR_DELIVERY"],
      OUT_FOR_DELIVERY: ["DELIVERED"],
      DELIVERED: [],
    };

    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT id, status
       FROM orders
       WHERE id = ?
       FOR UPDATE`,
      [orderId]
    );

    if (!orders.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const previousStatus = orders[0].status;
    const allowed = allowedTransitions[previousStatus] || [];

    if (!allowed.includes(newStatus)) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: `Cannot change order from ${previousStatus} to ${newStatus}.`,
      });
    }

    // ACCEPT ORDER
    if (newStatus === "ACCEPTED") {
      if (!Array.isArray(acceptedItems) || acceptedItems.length === 0) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Please enter accepted quantities for the products.",
        });
      }

      // Fetch original product prices instead of using
      // the previously discounted order_items.unit_price.
      const [orderItems] = await connection.execute(
        `SELECT
           oi.id,
           oi.product_id,
           oi.quantity,
           oi.product_name,
           p.price AS original_price,
           p.bulk_price
         FROM order_items oi
         INNER JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = ?
         FOR UPDATE`,
        [orderId]
      );

      if (!orderItems.length) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "This order has no products to accept.",
        });
      }

      // Ensure every order item is submitted exactly once.
      const submittedIds = acceptedItems.map((item) =>
        String(item.id)
      );

      const uniqueIds = new Set(submittedIds);

      if (
        uniqueIds.size !== orderItems.length ||
        acceptedItems.length !== orderItems.length ||
        orderItems.some(
          (item) => !uniqueIds.has(String(item.id))
        )
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Accepted quantities are missing or invalid.",
        });
      }

      const acceptedItemMap = new Map();

      for (const submittedItem of acceptedItems) {
        const acceptedQuantity = Number(
          submittedItem.accepted_quantity
        );

        const hasCustomPricing =
          submittedItem.unit_price !== undefined ||
          submittedItem.line_total !== undefined;

        if (
          !Number.isInteger(acceptedQuantity) ||
          acceptedQuantity < 0 ||
          (hasCustomPricing &&
            (
              !Number.isFinite(Number(submittedItem.unit_price)) ||
              Number(submittedItem.unit_price) < 0 ||
              !Number.isFinite(Number(submittedItem.line_total)) ||
              Number(submittedItem.line_total) < 0
            ))
        ) {
          await connection.rollback();

          return res.status(400).json({
            success: false,
            message:
              "Accepted quantities and product prices must be valid non-negative numbers.",
          });
        }

        acceptedItemMap.set(String(submittedItem.id), {
          acceptedQuantity,
          hasCustomPricing,
          unitPrice: Number(submittedItem.unit_price),
          lineTotal: Number(submittedItem.line_total),
        });
      }

      let acceptedTotalQuantity = 0;
      let acceptedTotalAmount = 0;

      for (const item of orderItems) {
        const submitted = acceptedItemMap.get(String(item.id));
        const acceptedQuantity = submitted.acceptedQuantity;

        const receivedQuantity = Number(item.quantity);

        if (acceptedQuantity > receivedQuantity) {
          await connection.rollback();

          return res.status(400).json({
            success: false,
            message: `Accepted quantity for ${item.product_name} cannot exceed received quantity (${receivedQuantity}).`,
          });
        }

        // Apply admin-entered product pricing when supplied.
        // Otherwise retain the existing automatic quantity/bulk pricing.
        const originalPrice = Number(item.original_price);

        let unitPrice = originalPrice;
        let pricingType = "STANDARD";

        if (submitted.hasCustomPricing) {
          unitPrice = Number(submitted.unitPrice.toFixed(4));

          if (
            acceptedQuantity >= 100 &&
            item.bulk_price !== null &&
            Math.abs(unitPrice - Number(item.bulk_price)) < 0.01
          ) {
            pricingType = "BULK";
          } else if (
            acceptedQuantity > 10 &&
            Math.abs(unitPrice - originalPrice * 0.95) < 0.01
          ) {
            pricingType = "QUANTITY_DISCOUNT";
          }
        } else if (
          acceptedQuantity >= 100 &&
          item.bulk_price !== null
        ) {
          unitPrice = Number(item.bulk_price);
          pricingType = "BULK";
        } else if (acceptedQuantity > 10) {
          unitPrice = originalPrice * 0.95;
          pricingType = "QUANTITY_DISCOUNT";
        }

        const lineTotal = submitted.hasCustomPricing
          ? Number(submitted.lineTotal.toFixed(2))
          : Number((acceptedQuantity * unitPrice).toFixed(2));

        const expectedLineTotal = Number(
          (acceptedQuantity * unitPrice).toFixed(2)
        );

        const roundingTolerance = Math.max(
          0.02,
          acceptedQuantity * 0.00005 + 0.01
        );

        if (
          submitted.hasCustomPricing &&
          Math.abs(expectedLineTotal - lineTotal) > roundingTolerance
        ) {
          await connection.rollback();

          return res.status(400).json({
            success: false,
            message: `Product total for ${item.product_name} does not match its accepted quantity and unit price.`,
          });
        }

        if (unitPrice > originalPrice + 0.01) {
          await connection.rollback();

          return res.status(400).json({
            success: false,
            message: `Product price for ${item.product_name} cannot exceed its original unit price.`,
          });
        }

        acceptedTotalQuantity += acceptedQuantity;
        acceptedTotalAmount += lineTotal;

        await connection.execute(
          `UPDATE order_items
           SET accepted_quantity = ?,
               unit_price = ?,
               line_total = ?,
               pricing_type = ?
           WHERE id = ? AND order_id = ?`,
          [
            acceptedQuantity,
            unitPrice.toFixed(4),
            lineTotal.toFixed(2),
            pricingType,
            item.id,
            orderId,
          ]
        );
      }

      if (acceptedTotalQuantity <= 0) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message:
            "At least one product must have an accepted quantity greater than zero.",
        });
      }

      acceptedTotalAmount = Number(
        acceptedTotalAmount.toFixed(2)
      );

      // The order total is the sum of the accepted product totals.
      // There is no separate order-level discount.
      await connection.execute(
        `UPDATE orders
         SET status = ?,
             total_items = ?,
             subtotal = ?,
             total_amount = ?
         WHERE id = ?`,
        [
          newStatus,
          acceptedTotalQuantity,
          acceptedTotalAmount.toFixed(2),
          acceptedTotalAmount.toFixed(2),
          orderId,
        ]
      );
    } else {
      await connection.execute(
        "UPDATE orders SET status = ? WHERE id = ?",
        [newStatus, orderId]
      );
    }

    // Record status history.
    await connection.execute(
      `INSERT INTO order_status_history
       (
         order_id,
         previous_status,
         new_status,
         reason,
         updated_by_admin_id
       )
       VALUES (?, ?, ?, ?, ?)`,
      [
        orderId,
        previousStatus,
        newStatus,
        reason?.trim() || null,
        req.admin.id,
      ]
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message:
        newStatus === "ACCEPTED"
          ? "Order accepted successfully with the entered quantities and product prices."
          : `Order ${newStatus.toLowerCase()} successfully.`,
      orderId: Number(orderId),
      previousStatus,
      status: newStatus,
    });
  } catch (error) {
    await connection.rollback();

    console.error("Update order status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update order status.",
    });
  } finally {
    connection.release();
  }
};
