import pool from "../../config/db.js";

// ADMIN DASHBOARD SUMMARY
export const getDashboardSummary = async (req, res) => {
  try {
    const [
      [vendorStats],
      [productStats],
      [orderStats],
      [revenueStats],
      [recentOrders],
      [lowStock],
    ] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) AS total_vendors,
          SUM(status = 'APPROVED') AS approved_vendors,
          SUM(status = 'PENDING') AS pending_vendors,
          SUM(status = 'REJECTED') AS rejected_vendors,
          SUM(status = 'BLOCKED') AS blocked_vendors
        FROM vendors
      `),

      pool.query(`
        SELECT
          COUNT(*) AS total_products,
          SUM(status = 'ACTIVE') AS active_products,
          SUM(status = 'INACTIVE') AS inactive_products
        FROM products
      `),

      pool.query(`
        SELECT
          COUNT(*) AS total_orders,
          SUM(status = 'RECEIVED') AS received_orders,
          SUM(status = 'ACCEPTED') AS accepted_orders,
          SUM(status = 'REJECTED') AS rejected_orders,
          SUM(status = 'PACKED') AS packed_orders,
          SUM(status = 'OUT_FOR_DELIVERY') AS out_for_delivery_orders,
          SUM(status = 'DELIVERED') AS delivered_orders
        FROM orders
      `),

      pool.query(`
        SELECT
          COALESCE(SUM(total_amount), 0) AS total_revenue
        FROM orders
        WHERE status != 'REJECTED'
      `),

      pool.query(`
        SELECT
          o.id,
          o.order_number,
          o.customer_name,
          o.total_amount,
          o.status,
          o.created_at,
          v.name AS vendor_name
        FROM orders o
        INNER JOIN vendors v ON v.id = o.vendor_id
        ORDER BY o.created_at DESC
        LIMIT 10
      `),

      pool.query(`
        SELECT
          i.product_id,
          p.name AS product_name,
          p.model_number,
          i.available_stock,
          i.minimum_stock
        FROM inventory i
        INNER JOIN products p ON p.id = i.product_id
        WHERE i.available_stock <= i.minimum_stock
        ORDER BY i.available_stock ASC
        LIMIT 10
      `),
    ]);

    return res.status(200).json({
      success: true,
      dashboard: {
        vendors: vendorStats[0],
        products: productStats[0],
        orders: orderStats[0],
        revenue: revenueStats[0],
        recentOrders,
        lowStockProducts: lowStock,
      },
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load dashboard.",
    });
  }
};
