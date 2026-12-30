
import pool from "../../config/db.js";
import crypto from "crypto";

// PLACE ORDER
export const placeOrder = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const {
      customer_name,
      customer_email,
      customer_phone,
      customer_address,
      items,
    } = req.body;

    if (
      !customer_name?.trim() ||
      !customer_email?.trim() ||
      !customer_phone?.trim() ||
      !customer_address?.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer details and order items are required.",
      });
    }

    await connection.beginTransaction();

    let subtotal = 0;
    let totalItems = 0;
    const orderItems = [];

    for (const item of items) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Invalid product or quantity.",
        });
      }

      const [products] = await connection.execute(
        `SELECT
          id,
          model_number,
          name,
          price,
          bulk_price,
          minimum_order_quantity,
          status
         FROM products
         WHERE id = ?
         LIMIT 1`,
        [productId]
      );

      if (!products.length || products[0].status !== "ACTIVE") {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: `Product ${productId} is unavailable.`,
        });
      }

      const product = products[0];

      if (quantity < Number(product.minimum_order_quantity)) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: `${product.name} requires a minimum order quantity of ${product.minimum_order_quantity}.`,
        });
      }

      let unitPrice = Number(product.price);
      let pricingType = "STANDARD";

      if (quantity >= 100 && product.bulk_price !== null) {
        unitPrice = Number(product.bulk_price);
        pricingType = "BULK";
      } else if (quantity > 10) {
        unitPrice = unitPrice * 0.95;
        pricingType = "QUANTITY_DISCOUNT";
      }

      const lineTotal = Number(
        (unitPrice * quantity).toFixed(2)
      );

      orderItems.push({
        product_id: product.id,
        model_number: product.model_number,
        product_name: product.name,
        quantity,
        accepted_quantity: 0,
        original_unit_price: Number(product.price),
        unit_price: unitPrice,
        line_total: lineTotal,
        pricing_type: pricingType,
      });

      subtotal += lineTotal;
      totalItems += quantity;
    }

    const totalAmount = Number(subtotal.toFixed(2));

    const orderNumber = `TXN-${Date.now()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const [orderResult] = await connection.execute(
      `INSERT INTO orders
       (
         order_number,
         vendor_id,
         customer_name,
         customer_email,
         customer_phone,
         customer_address,
         total_items,
         subtotal,
         total_amount,
         status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'RECEIVED')`,
      [
        orderNumber,
        req.vendor.id,
        customer_name.trim(),
        customer_email.trim(),
        customer_phone.trim(),
        customer_address.trim(),
        totalItems,
        totalAmount,
        totalAmount,
      ]
    );

    for (const item of orderItems) {
      await connection.execute(
        `INSERT INTO order_items
         (
           order_id,
           product_id,
           model_number,
           product_name,
           quantity,
           accepted_quantity,
           unit_price,
           line_total,
           pricing_type
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderResult.insertId,
          item.product_id,
          item.model_number,
          item.product_name,
          item.quantity,
          item.accepted_quantity,
          item.unit_price,
          item.line_total,
          item.pricing_type,
        ]
      );
    }

    await connection.execute(
      `INSERT INTO order_status_history
       (
         order_id,
         previous_status,
         new_status,
         reason,
         updated_by_admin_id
       )
       VALUES (?, NULL, 'RECEIVED', 'Order placed by vendor', NULL)`,
      [orderResult.insertId]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      order: {
        id: orderResult.insertId,
        order_number: orderNumber,
        total_items: totalItems,
        subtotal: totalAmount,
        total_amount: totalAmount,
        status: "RECEIVED",
        items: orderItems,
      },
    });
  } catch (error) {
    await connection.rollback();

    console.error("Place order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to place order.",
    });
  } finally {
    connection.release();
  }
};

// GET VENDOR ORDERS
export const getVendorOrders = async (req, res) => {
  try {
    const [orders] = await pool.execute(
      `SELECT
        id,
        order_number,
        total_items,
        subtotal,
        total_amount,
        status,
        created_at
       FROM orders
       WHERE vendor_id = ?
       ORDER BY created_at DESC`,
      [req.vendor.id]
    );

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get vendor orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your orders.",
    });
  }
};

// GET VENDOR ORDER DETAILS
export const getVendorOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    // Only allow the logged-in vendor to access their own order.
    const [orders] = await pool.execute(
      `SELECT *
       FROM orders
       WHERE id = ? AND vendor_id = ?
       LIMIT 1`,
      [orderId, req.vendor.id]
    );

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    // Includes original quantity, accepted_quantity and line_total.
    const [items] = await pool.execute(
      `SELECT
        oi.id,
        oi.order_id,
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
       LEFT JOIN products p
         ON p.id = oi.product_id
       WHERE oi.order_id = ?
       ORDER BY oi.id ASC`,
      [orderId]
    );

    // Fetch every status update with its actual date and time.
    const [history] = await pool.execute(
      `SELECT
        h.id,
        h.order_id,
        h.previous_status,
        h.new_status,
        h.reason,
        h.updated_by_admin_id,
        h.created_at,
        a.name AS admin_name
       FROM order_status_history h
       LEFT JOIN admins a
         ON a.id = h.updated_by_admin_id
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
    console.error("Get vendor order details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch order details.",
    });
  }
};
