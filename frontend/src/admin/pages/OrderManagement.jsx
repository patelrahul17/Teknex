import { useEffect, useMemo, useState, useCallback } from "react";
import {
  Search,
  Eye,
  FileDown,
  X,
  Package,
  Truck,
  Clock,
  ClipboardList,
  RefreshCw,
  CheckCircle,
  XCircle,
} from "lucide-react";

import api from "../../services/api";
import { downloadOrderInvoice } from "../../utils/orderInvoice";

const ORDER_STATUSES = [
  "RECEIVED",
  "ACCEPTED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "REJECTED",
];

const STATUS_LABELS = {
  RECEIVED: "Received",
  ACCEPTED: "Accepted",
  PACKED: "Packed",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  REJECTED: "Rejected",
};

const NEXT_STATUS = {
  ACCEPTED: "PACKED",
  PACKED: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
};

const getOrderId = (order) => order.id;

const getOrderNumber = (order) =>
  order.order_number || order.orderNumber || `ORD-${order.id}`;

const getCustomerName = (order) =>
  order.vendor_name ||
  order.vendorName ||
  order.customer_name ||
  order.customerName ||
  "Unknown Customer";

const getCustomerEmail = (order) =>
  order.vendor_email ||
  order.vendorEmail ||
  order.customer_email ||
  order.customerEmail ||
  "—";

const getCustomerPhone = (order) =>
  order.customer_phone || order.customerPhone || order.phone || "—";

const getCustomerAddress = (order) =>
  order.customer_address || order.customerAddress || order.address || "—";

const getOrderItems = (order) =>
  Array.isArray(order.items) ? order.items : [];

const getItemName = (item) =>
  item.product_name || item.productName || item.name || item.title || "Product";

const getItemModel = (item) =>
  item.model_number || item.modelNo || item.model || item.code || "—";

const getItemQuantity = (item) => Number(item.quantity || item.qty || 0);

const getItemPrice = (item) =>
  Number(
    item.unit_price ?? item.price ?? item.selling_price ?? item.unitPrice ?? 0,
  );

const getOriginalItemPrice = (item) =>
  Number(
    item.original_unit_price ??
      item.unit_price ??
      item.price ??
      item.selling_price ??
      item.unitPrice ??
      0,
  );

const calculateItemPricing = (item, quantity) => {
  const originalPrice = getOriginalItemPrice(item);

  let unitPrice = originalPrice;
  let discountLabel = "No discount";
  let pricingType = "STANDARD";

  if (
    quantity >= 100 &&
    item.bulk_price !== null &&
    item.bulk_price !== undefined
  ) {
    unitPrice = Number(item.bulk_price);
    discountLabel = "Bulk Price";
    pricingType = "BULK";
  } else if (quantity > 10) {
    unitPrice = originalPrice * 0.95;
    discountLabel = "5%";
    pricingType = "QUANTITY_DISCOUNT";
  }

  unitPrice = Number(unitPrice.toFixed(2));

  return {
    originalPrice,
    unitPrice,
    discountLabel,
    pricingType,
    lineTotal: Number((quantity * unitPrice).toFixed(2)),
  };
};

// Default discount from the existing quantity and bulk-price rules.
const getDefaultDiscountPercentage = (item, quantity) => {
  const originalPrice = getOriginalItemPrice(item);

  if (originalPrice <= 0 || quantity <= 0) return 0;

  if (
    quantity >= 100 &&
    item.bulk_price !== null &&
    item.bulk_price !== undefined
  ) {
    return Math.min(
      100,
      Math.max(0, (1 - Number(item.bulk_price) / originalPrice) * 100),
    );
  }

  return quantity > 10 ? 5 : 0;
};

// Calculate product pricing from its discount percentage.
const calculateCustomItemPricing = (item, quantity, discountPercentage) => {
  const originalPrice = getOriginalItemPrice(item);
  const discount = Math.min(100, Math.max(0, Number(discountPercentage) || 0));

  const unitPrice = Number((originalPrice * (1 - discount / 100)).toFixed(2));

  return {
    originalPrice,
    unitPrice,
    discountPercentage: discount,
    lineTotal: Number((unitPrice * quantity).toFixed(2)),
  };
};

// Calculate the saved discount for an accepted product.
const getSavedDiscountPercentage = (item) => {
  const originalPrice = getOriginalItemPrice(item);
  const savedUnitPrice = getItemPrice(item);

  if (originalPrice <= 0) return 0;

  return Number(
    Math.min(
      100,
      Math.max(0, (1 - savedUnitPrice / originalPrice) * 100),
    ).toFixed(2),
  );
};

const getAcceptedQuantity = (item) =>
  item.accepted_quantity === null || item.accepted_quantity === undefined
    ? null
    : Number(item.accepted_quantity);

const getOrderTotal = (order) =>
  Number(
    order.total_amount ??
      order.totalAmount ??
      order.grandTotal ??
      order.total ??
      order.amount ??
      0,
  );

const normalizeStatus = (status) => {
  const normalized = String(status || "RECEIVED")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  return ORDER_STATUSES.includes(normalized) ? normalized : "RECEIVED";
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function StatusBadge({ status }) {
  const styles = {
    RECEIVED: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    ACCEPTED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    PACKED: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    OUT_FOR_DELIVERY: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    DELIVERED: "bg-green-500/10 text-green-400 border-green-500/20",
    REJECTED: "bg-red-500/10 text-red-400 border-red-500/20",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-bold ${
        styles[status] || styles.RECEIVED
      }`}
    >
      {STATUS_LABELS[status] || "Received"}
    </span>
  );
}

function OrderManagement() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [viewingOrder, setViewingOrder] = useState(null);

  const [acceptedQuantities, setAcceptedQuantities] = useState({});
  const [productPricingDrafts, setProductPricingDrafts] = useState({});

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD ORDERS
  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/orders");

      const result = response.data;

      if (!result?.success) {
        throw new Error(result?.message || "Unable to load orders.");
      }

      const normalizedOrders = (result.orders || []).map((order) => ({
        ...order,
        status: normalizeStatus(order.status),
      }));

      setOrders(normalizedOrders);
    } catch (err) {
      console.error("Load orders error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load orders. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // INITIALIZE ACCEPTED QUANTITY INPUTS
  const initializeAcceptedQuantities = (order) => {
    const initialValues = {};

    getOrderItems(order).forEach((item) => {
      const savedQuantity = getAcceptedQuantity(item);

      initialValues[item.id] =
        savedQuantity === null ? "" : String(savedQuantity);
    });

    setAcceptedQuantities(initialValues);
    setProductPricingDrafts({});
  };

  // LOAD ORDER DETAILS
  const openOrderDetails = async (order) => {
    try {
      setDetailsLoading(true);
      setError("");
      setViewingOrder(null);
      setAcceptedQuantities({});
      setProductPricingDrafts({});

      const response = await api.get(`/admin/orders/${getOrderId(order)}`);

      if (!response.data?.success || !response.data?.order) {
        throw new Error("Unable to load order details.");
      }

      const detailedOrder = {
        ...response.data.order,
        status: normalizeStatus(response.data.order.status),
      };

      setViewingOrder(detailedOrder);
      initializeAcceptedQuantities(detailedOrder);
    } catch (err) {
      console.error("Order details error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load order details.",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // UPDATE ACCEPTED QUANTITY INPUT
  const handleAcceptedQuantityChange = (itemId, value) => {
    if (value !== "" && !/^\d+$/.test(value)) return;

    setAcceptedQuantities((previous) => ({
      ...previous,
      [itemId]: value,
    }));

    // Reapply the automatic discount when accepted quantity changes.
    setProductPricingDrafts((previous) => {
      const next = { ...previous };
      delete next[itemId];
      return next;
    });
  };

  // GET CURRENT PRODUCT PRICING
  const getProductPricing = (item, quantity) => {
    const draft = productPricingDrafts[item.id];
    const automaticPricing = calculateItemPricing(item, quantity);
    const originalPrice = getOriginalItemPrice(item);
    const isBulkPricing = automaticPricing.pricingType === "BULK";

    // Keep an empty string in the input while the user is editing.
    // Use the automatic price for calculations until a value is entered.
    if (draft?.discountPercentage !== undefined) {
      if (draft.discountPercentage === "") {
        return {
          ...automaticPricing,
          discountPercentage: getDefaultDiscountPercentage(item, quantity),
          isBulkPricing,
          discountInputValue: "",
          unitPriceInputValue: null,
          totalInputValue: null,
        };
      }

      const customPricing = calculateCustomItemPricing(
        item,
        quantity,
        Number(draft.discountPercentage),
      );

      return {
        ...customPricing,
        pricingType: "CUSTOM",
        isBulkPricing: false,
        discountInputValue: draft.discountPercentage,
        unitPriceInputValue: null,
        totalInputValue: null,
      };
    }

    if (draft?.unitPrice !== undefined) {
      if (draft.unitPrice === "") {
        return {
          ...automaticPricing,
          discountPercentage: getDefaultDiscountPercentage(item, quantity),
          isBulkPricing,
          discountInputValue: null,
          unitPriceInputValue: "",
          totalInputValue: null,
        };
      }

      const unitPrice = Number(draft.unitPrice);
      const discountPercentage =
        originalPrice > 0
          ? Math.min(
              100,
              Math.max(0, (1 - unitPrice / originalPrice) * 100),
            )
          : 0;

      return {
        originalPrice,
        unitPrice,
        lineTotal: Number((unitPrice * quantity).toFixed(2)),
        discountPercentage,
        pricingType: "CUSTOM",
        isBulkPricing: false,
        discountInputValue: discountPercentage.toFixed(2),
        unitPriceInputValue: draft.unitPrice,
        totalInputValue: null,
      };
    }

    if (draft?.lineTotal !== undefined) {
      if (draft.lineTotal === "") {
        return {
          ...automaticPricing,
          discountPercentage: getDefaultDiscountPercentage(item, quantity),
          isBulkPricing,
          discountInputValue: null,
          unitPriceInputValue: null,
          totalInputValue: "",
        };
      }

      const lineTotal = Number(draft.lineTotal);
      const unitPrice =
        quantity > 0 ? Number((lineTotal / quantity).toFixed(4)) : 0;
      const discountPercentage =
        originalPrice > 0
          ? Math.min(100, Math.max(0, (1 - unitPrice / originalPrice) * 100))
          : 0;

      return {
        originalPrice,
        unitPrice,
        lineTotal: Number(lineTotal.toFixed(2)),
        discountPercentage,
        pricingType: "CUSTOM",
        isBulkPricing: false,
        discountInputValue: discountPercentage.toFixed(2),
        unitPriceInputValue: null,
        totalInputValue: draft.lineTotal,
      };
    }

    return {
      ...automaticPricing,
      discountPercentage: getDefaultDiscountPercentage(item, quantity),
      isBulkPricing,
      discountInputValue: null,
      unitPriceInputValue: null,
      totalInputValue: null,
    };
  };

  // EDIT PRODUCT DISCOUNT PERCENTAGE
  const handleProductDiscountChange = (item, value) => {
    if (value !== "" && (!/^\d*\.?\d*$/.test(value) || Number(value) > 100)) {
      return;
    }

    setProductPricingDrafts((previous) => ({
      ...previous,
      [item.id]: {
        discountPercentage: value,
      },
    }));
  };

  // EDIT PRODUCT TOTAL
  const handleProductTotalChange = (item, quantity, value) => {
    if (value !== "" && (!/^\d*\.?\d*$/.test(value) || Number(value) < 0)) {
      return;
    }

    const originalTotal = getOriginalItemPrice(item) * quantity;
    if (quantity <= 0 || originalTotal <= 0) return;

    // Product total cannot exceed the original price multiplied by quantity.
    if (value !== "" && Number(value) > originalTotal) return;

    setProductPricingDrafts((previous) => ({
      ...previous,
      [item.id]: {
        lineTotal: value,
      },
    }));
  };

  // EDIT FINAL UNIT PRICE
  const handleProductUnitPriceChange = (item, quantity, value) => {
    if (value !== "" && (!/^\d*\.?\d*$/.test(value) || Number(value) < 0)) {
      return;
    }

    const originalPrice = getOriginalItemPrice(item);
    if (quantity <= 0 || originalPrice <= 0) return;

    // Final unit price cannot exceed the original unit price.
    if (value !== "" && Number(value) > originalPrice) return;

    setProductPricingDrafts((previous) => ({
      ...previous,
      [item.id]: {
        unitPrice: value,
      },
    }));
  };

  // UPDATE ORDER STATUS
  const updateOrderStatus = async (
    order,
    newStatus,
    reason = "",
    acceptedItems = null,
  ) => {
    const orderId = getOrderId(order);

    try {
      setProcessingId(orderId);
      setError("");
      setSuccess("");

      const payload = {
        status: newStatus,
        ...(reason ? { reason } : {}),
        ...(acceptedItems ? { acceptedItems } : {}),
      };

      const response = await api.patch(
        `/admin/orders/${orderId}/status`,
        payload,
      );

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Unable to update order.");
      }

      setSuccess(response.data.message || "Order updated successfully.");

      await loadOrders();

      // Refresh currently opened order details.
      const detailResponse = await api.get(`/admin/orders/${orderId}`);

      if (detailResponse.data?.success) {
        const updatedOrder = {
          ...detailResponse.data.order,
          status: normalizeStatus(detailResponse.data.order.status),
        };

        setViewingOrder(updatedOrder);
        initializeAcceptedQuantities(updatedOrder);
      }
    } catch (err) {
      console.error("Update order status error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update order status.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  // ACCEPT ORDER
  const handleAccept = async (order) => {
    const items = getOrderItems(order);

    if (!items.length) {
      window.alert("This order does not contain any products.");
      return;
    }

    const acceptedItems = [];

    for (const item of items) {
      const value = acceptedQuantities[item.id];

      if (value === "" || value === undefined || value === null) {
        window.alert(
          `Please enter accepted quantity for ${getItemName(item)}.`,
        );
        return;
      }

      const acceptedQuantity = Number(value);
      const receivedQuantity = getItemQuantity(item);

      if (!Number.isInteger(acceptedQuantity) || acceptedQuantity < 0) {
        window.alert("Accepted quantity must be a valid whole number.");
        return;
      }

      if (acceptedQuantity > receivedQuantity) {
        window.alert(
          `Accepted quantity for ${getItemName(item)} cannot exceed received quantity (${receivedQuantity}).`,
        );
        return;
      }

      const pricing = getProductPricing(item, acceptedQuantity);

      acceptedItems.push({
        id: item.id,
        accepted_quantity: acceptedQuantity,
        unit_price: pricing.unitPrice,
        line_total: pricing.lineTotal,
      });
    }

    const totalAccepted = acceptedItems.reduce(
      (total, item) => total + item.accepted_quantity,
      0,
    );

    if (totalAccepted <= 0) {
      window.alert(
        "At least one product must have an accepted quantity greater than zero.",
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to accept order ${getOrderNumber(order)} with the entered quantities?`,
    );

    if (!confirmed) return;

    await updateOrderStatus(order, "ACCEPTED", "", acceptedItems);
  };

  // REJECT ORDER
  const handleReject = async (order) => {
    const reason = window.prompt(
      `Enter the reason for rejecting order ${getOrderNumber(order)}:`,
    );

    if (reason === null) return;

    if (!reason.trim()) {
      window.alert("Please enter a rejection reason.");
      return;
    }

    await updateOrderStatus(order, "REJECTED", reason.trim());
  };

  // NEXT STATUS
  const handleNextStatus = async (order) => {
    const currentStatus = normalizeStatus(order.status);
    const nextStatus = NEXT_STATUS[currentStatus];

    if (!nextStatus) return;

    const confirmed = window.confirm(
      `Move order ${getOrderNumber(order)} to ${STATUS_LABELS[nextStatus]}?`,
    );

    if (!confirmed) return;

    await updateOrderStatus(order, nextStatus);
  };

  // SUMMARY COUNTS
  const counts = useMemo(
    () => ({
      total: orders.length,
      received: orders.filter((o) => o.status === "RECEIVED").length,
      processing: orders.filter((o) =>
        ["ACCEPTED", "PACKED", "OUT_FOR_DELIVERY"].includes(o.status),
      ).length,
      delivered: orders.filter((o) => o.status === "DELIVERED").length,
      rejected: orders.filter((o) => o.status === "REJECTED").length,
    }),
    [orders],
  );

  // SEARCH AND FILTER
  const filteredOrders = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesFilter =
        activeFilter === "ALL" || order.status === activeFilter;

      const matchesSearch = [
        getOrderNumber(order),
        getCustomerName(order),
        getCustomerEmail(order),
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(searchText),
      );

      return matchesFilter && matchesSearch;
    });
  }, [orders, search, activeFilter]);

  const filters = [
    { label: "All Orders", value: "ALL" },
    { label: "Received", value: "RECEIVED" },
    { label: "Accepted", value: "ACCEPTED" },
    { label: "Packed", value: "PACKED" },
    { label: "Out for Delivery", value: "OUT_FOR_DELIVERY" },
    { label: "Delivered", value: "DELIVERED" },
    { label: "Rejected", value: "REJECTED" },
  ];

  // CALCULATE ACCEPTED ORDER TOTAL FROM PRODUCT TOTALS
  const acceptedTotal = useMemo(() => {
    if (!viewingOrder) return 0;

    return Number(
      getOrderItems(viewingOrder)
        .reduce((total, item) => {
          if (viewingOrder.status !== "RECEIVED") {
            return total + Number(item.line_total || 0);
          }

          const value = acceptedQuantities[item.id];

          const quantity =
            value === "" || value === null || value === undefined
              ? 0
              : Number(value);

          return total + getProductPricing(item, quantity).lineTotal;
        }, 0)
        .toFixed(2),
    );
  }, [viewingOrder, acceptedQuantities, productPricingDrafts]);

  // CLOSE MODAL
  const closeOrderDetails = () => {
    setViewingOrder(null);
    setAcceptedQuantities({});
    setProductPricingDrafts({});
  };

  // DOWNLOAD ACCEPTED ORDER INVOICE
  const handleDownloadInvoice = async (order) => {
    try {
      setError("");

      const response = await api.get(`/admin/orders/${getOrderId(order)}`);

      if (!response.data?.success || !response.data?.order) {
        throw new Error("Unable to fetch order details.");
      }

      const detailedOrder = response.data.order;
      downloadOrderInvoice(detailedOrder, detailedOrder.items || []);
    } catch (err) {
      console.error("Invoice download error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to download invoice.",
      );
    }
  };

  // UI
  return (
    <div className="space-y-6">
      <div className="admin-page-heading">
        <div>
          <h1>Order Management</h1>
          <p>Review vendor orders and manage order fulfilment.</p>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          disabled={loading}
          className="admin-secondary-button flex items-center gap-2"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Orders
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400">
          {success}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Total Orders</p>
              <h2>{counts.total}</h2>
            </div>
            <div className="admin-stat-icon">
              <ClipboardList size={23} />
            </div>
          </div>
          <span>All received orders</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Received Orders</p>
              <h2>{counts.received}</h2>
            </div>
            <div className="admin-stat-icon">
              <Clock size={23} />
            </div>
          </div>
          <span>Awaiting admin decision</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Processing Orders</p>
              <h2>{counts.processing}</h2>
            </div>
            <div className="admin-stat-icon">
              <Package size={23} />
            </div>
          </div>
          <span>Accepted and being processed</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Delivered Orders</p>
              <h2>{counts.delivered}</h2>
            </div>
            <div className="admin-stat-icon">
              <Truck size={23} />
            </div>
          </div>
          <span>Successfully delivered</span>
        </div>
      </div>

      {/* ORDERS TABLE */}
      <section className="admin-panel admin-inventory-panel">
        <div className="admin-inventory-heading">
          <div>
            <h3>All Orders</h3>
            <p>View orders and manage order fulfilment.</p>
          </div>

          <div className="admin-vendor-search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order or vendor..."
            />
          </div>
        </div>

        {/* STATUS FILTERS */}
        <div className="flex flex-wrap gap-2 border-b border-[#39393F] px-5 py-4">
          {filters.map((filter) => (
            <button
              type="button"
              key={filter.value}
              onClick={() => setActiveFilter(filter.value)}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                activeFilter === filter.value
                  ? "bg-[#C8102E] text-white"
                  : "bg-[#29292E] text-gray-400 hover:text-white"
              }`}
            >
              {filter.label}
              {filter.value === "ALL"
                ? ` (${counts.total})`
                : filter.value === "RECEIVED"
                  ? ` (${counts.received})`
                  : ""}
            </button>
          ))}
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Vendor / Customer</th>
                <th>Email</th>
                <th>Products</th>
                <th>Total Amount</th>
                <th>Order Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="admin-table-empty">
                    Loading orders...
                  </td>
                </tr>
              ) : filteredOrders.length > 0 ? (
                filteredOrders.map((order) => (
                  <tr key={getOrderId(order)}>
                    <td className="font-mono font-bold text-white">
                      {getOrderNumber(order)}
                    </td>

                    <td className="font-semibold text-white">
                      {getCustomerName(order)}
                    </td>

                    <td>{getCustomerEmail(order)}</td>

                    <td>{order.total_items ?? "—"} item(s)</td>

                    <td className="font-bold text-white">
                      {formatCurrency(getOrderTotal(order))}
                    </td>

                    <td>{formatDate(order.created_at || order.createdAt)}</td>

                    <td>
                      <StatusBadge status={order.status} />
                    </td>

                    {/* ORDER ACTIONS */}
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openOrderDetails(order)}
                          title="View order"
                          className="admin-vendor-icon-button"
                        >
                          <Eye size={16} />
                        </button>

                        {[
                          "ACCEPTED",
                          "PACKED",
                          "OUT_FOR_DELIVERY",
                          "DELIVERED",
                        ].includes(normalizeStatus(order.status)) && (
                          <button
                            type="button"
                            onClick={() => handleDownloadInvoice(order)}
                            title="Download invoice PDF"
                            aria-label="Download invoice PDF"
                            className="admin-vendor-icon-button"
                          >
                            <FileDown size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="admin-table-empty">
                    <div className="flex flex-col items-center gap-3">
                      <ClipboardList size={32} />
                      <p>
                        {search
                          ? "No orders match your search."
                          : "No orders available yet."}
                      </p>
                      <span className="text-xs text-gray-500">
                        Orders submitted by vendors will appear here.
                      </span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-vendor-footer">
          Showing {filteredOrders.length} of {orders.length} orders
        </div>
      </section>
      {/* ORDER DETAILS MODAL */}
      {(viewingOrder || detailsLoading) && (
        <div className="admin-modal-backdrop" onClick={closeOrderDetails}>
          <div
            className="admin-modal-card max-h-[90vh] w-full max-w-4xl overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-modal-heading bg-[#1C1C20]">
              <div>
                <h2>Order Details</h2>
                <p>
                  {viewingOrder
                    ? `Order ${getOrderNumber(viewingOrder)}`
                    : "Loading order..."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeOrderDetails}
                className="admin-vendor-icon-button"
              >
                <X size={19} />
              </button>
            </div>

            {detailsLoading ? (
              <p className="py-10 text-center text-gray-400">
                Loading order details...
              </p>
            ) : viewingOrder ? (
              <>
                {/* CUSTOMER / VENDOR DETAILS */}
                <div className="mb-5 grid grid-cols-2 gap-4 rounded-xl border border-[#39393F] bg-[#17171B] p-4">
                  <div>
                    <p className="text-xs text-gray-500">Vendor / Customer</p>
                    <p className="mt-1 font-semibold text-white">
                      {getCustomerName(viewingOrder)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="mt-1 break-all font-semibold text-white">
                      {getCustomerEmail(viewingOrder)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Phone</p>
                    <p className="mt-1 font-semibold text-white">
                      {getCustomerPhone(viewingOrder)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Order Date</p>
                    <p className="mt-1 font-semibold text-white">
                      {formatDate(
                        viewingOrder.created_at || viewingOrder.createdAt,
                      )}
                    </p>
                  </div>

                  <div className="col-span-2">
                    <p className="text-xs text-gray-500">Delivery Address</p>
                    <p className="mt-1 text-sm text-white">
                      {getCustomerAddress(viewingOrder)}
                    </p>
                  </div>

                  <div className="col-span-2">
                    <p className="text-xs text-gray-500">Order Status</p>
                    <div className="mt-2">
                      <StatusBadge status={viewingOrder.status} />
                    </div>
                  </div>
                </div>

                {/* ORDERED PRODUCTS */}
                <h3 className="mb-3 text-sm font-bold text-white">
                  Ordered Products
                </h3>

                <div className="admin-table-wrapper">
                  <table className="admin-table min-w-[950px]">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Model</th>
                        <th>Received Quantity</th>
                        <th>Accepted Quantity</th>
                        <th>Original Unit Price</th>
                        <th>Discount %</th>
                        <th>Final Unit Price</th>
                        <th>Product Total</th>
                      </tr>
                    </thead>

                    <tbody>
                      {getOrderItems(viewingOrder).length > 0 ? (
                        getOrderItems(viewingOrder).map((item, index) => {
                          const receivedQuantity = getItemQuantity(item);

                          const acceptedValue =
                            acceptedQuantities[item.id] ?? "";

                          const acceptedQuantity =
                            acceptedValue === "" ? 0 : Number(acceptedValue);

                          const canEdit = viewingOrder.status === "RECEIVED";

                          const savedAcceptedQuantity =
                            getAcceptedQuantity(item);

                          const displayQuantity = canEdit
                            ? acceptedQuantity
                            : (savedAcceptedQuantity ?? 0);

                          const originalPrice = getOriginalItemPrice(item);

                          const pricing = canEdit
                            ? getProductPricing(item, displayQuantity)
                            : {
                                originalPrice,
                                unitPrice: getItemPrice(item),
                                lineTotal: Number(item.line_total || 0),
                                discountPercentage:
                                  getSavedDiscountPercentage(item),
                                isBulkPricing: item.pricing_type === "BULK",
                                discountInputValue: null,
                                totalInputValue: null,
                              };

                          return (
                            <tr key={item.id || index}>
                              <td className="font-semibold text-white">
                                {getItemName(item)}
                              </td>

                              <td>{getItemModel(item)}</td>

                              <td>
                                <span className="font-semibold text-white">
                                  {receivedQuantity}
                                </span>
                              </td>

                              <td>
                                {canEdit ? (
                                  <input
                                    type="number"
                                    min="0"
                                    max={receivedQuantity}
                                    step="1"
                                    value={acceptedValue}
                                    onChange={(event) =>
                                      handleAcceptedQuantityChange(
                                        item.id,
                                        event.target.value,
                                      )
                                    }
                                    placeholder="Enter qty"
                                    className="w-24 rounded-lg border border-[#48484F] bg-[#222226] px-3 py-2 text-sm text-white outline-none focus:border-red-500"
                                  />
                                ) : (
                                  <span className="font-semibold text-green-400">
                                    {savedAcceptedQuantity === null
                                      ? "Not recorded"
                                      : savedAcceptedQuantity}
                                  </span>
                                )}
                              </td>

                              {/* ORIGINAL UNIT PRICE */}
                              <td>{formatCurrency(originalPrice)}</td>

                              {/* PRODUCT DISCOUNT */}
                              <td>
                                {pricing.isBulkPricing ? (
                                  <span className="whitespace-nowrap text-xs font-semibold text-blue-400">
                                    Bulk price applied
                                  </span>
                                ) : canEdit ? (
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="text"
                                      inputMode="decimal"
                                      value={
                                        pricing.discountInputValue !== null
                                          ? pricing.discountInputValue
                                          : Number(
                                              pricing.discountPercentage,
                                            ).toFixed(2)
                                      }
                                      onChange={(event) =>
                                        handleProductDiscountChange(
                                          item,
                                          event.target.value,
                                        )
                                      }
                                      placeholder="0.00"
                                      className="w-20 rounded-lg border border-[#48484F] bg-[#222226] px-2 py-2 text-sm text-white outline-none focus:border-red-500"
                                    />
                                    <span className="text-gray-400">%</span>
                                  </div>
                                ) : (
                                  <span
                                    className={
                                      pricing.discountPercentage > 0
                                        ? "font-semibold text-green-400"
                                        : "text-gray-400"
                                    }
                                  >
                                    {pricing.discountPercentage.toFixed(2)}%
                                  </span>
                                )}
                              </td>

                              {/* FINAL UNIT PRICE */}
                              <td>
                                {canEdit ? (
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={
                                      pricing.unitPriceInputValue !== null &&
                                      pricing.unitPriceInputValue !== undefined
                                        ? pricing.unitPriceInputValue
                                        : Number(pricing.unitPrice).toFixed(2)
                                    }
                                    onChange={(event) =>
                                      handleProductUnitPriceChange(
                                        item,
                                        displayQuantity,
                                        event.target.value,
                                      )
                                    }
                                    placeholder="0.00"
                                    className="w-28 rounded-lg border border-[#48484F] bg-[#222226] px-2 py-2 text-sm font-bold text-white outline-none focus:border-red-500"
                                  />
                                ) : (
                                  <span className="font-semibold text-white">
                                    {formatCurrency(pricing.unitPrice)}
                                  </span>
                                )}
                              </td>

                              {/* PRODUCT TOTAL */}
                              <td>
                                {canEdit ? (
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={
                                      pricing.totalInputValue !== null
                                        ? pricing.totalInputValue
                                        : Number(pricing.lineTotal).toFixed(2)
                                    }
                                    onChange={(event) =>
                                      handleProductTotalChange(
                                        item,
                                        displayQuantity,
                                        event.target.value,
                                      )
                                    }
                                    placeholder="0.00"
                                    className="w-28 rounded-lg border border-[#48484F] bg-[#222226] px-2 py-2 text-sm font-bold text-white outline-none focus:border-red-500"
                                  />
                                ) : (
                                  <span className="font-bold text-white">
                                    {formatCurrency(pricing.lineTotal)}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan="8" className="admin-table-empty">
                            No product details available for this order.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {viewingOrder.status === "RECEIVED" && (
                  <p className="mt-2 text-xs text-gray-400">
                    Enter the accepted quantity and adjust the product discount
                    percentage or product total. These two product values update
                    each other automatically. The overall order total is
                    calculated automatically and is not editable. Accepted
                    quantity cannot exceed received quantity.
                  </p>
                )}

                {/* ORDER TOTAL - READ ONLY */}
                <div className="mt-4 flex justify-end">
                  <div className="text-right">
                    <p className="text-xs text-gray-400">
                      {viewingOrder.status === "RECEIVED"
                        ? "Calculated Accepted Order Total"
                        : "Accepted Order Total"}
                    </p>

                    <p className="mt-1 text-xl font-black text-white">
                      {formatCurrency(
                        viewingOrder.status === "RECEIVED"
                          ? acceptedTotal
                          : getOrderTotal(viewingOrder),
                      )}
                    </p>
                  </div>
                </div>

                {/* ORDER STATUS HISTORY */}
                {viewingOrder.history?.length > 0 && (
                  <div className="mt-5">
                    <h3 className="mb-3 text-sm font-bold text-white">
                      Order Status History
                    </h3>

                    <div className="space-y-3">
                      {viewingOrder.history.map((entry, index) => (
                        <div
                          key={entry.id || index}
                          className="rounded-lg border border-[#39393F] bg-[#17171B] p-3"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge
                              status={normalizeStatus(entry.new_status)}
                            />
                            <span className="text-xs text-gray-400">
                              {formatDate(entry.created_at)}
                            </span>
                          </div>

                          <p className="mt-2 text-xs text-gray-400">
                            Previous: {entry.previous_status || "—"}
                            {" · "}
                            Updated by: {entry.admin_name || "Administrator"}
                          </p>

                          {entry.reason && (
                            <p className="mt-1 text-sm text-gray-300">
                              Reason: {entry.reason}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : null}

            {/* ACTIONS ONLY INSIDE MODAL */}
            <div className="admin-modal-actions sticky bottom-0 border-t border-[#39393F] bg-[#1C1C20]">
              {viewingOrder?.status === "RECEIVED" && (
                <>
                  <button
                    type="button"
                    onClick={() => handleReject(viewingOrder)}
                    disabled={processingId === getOrderId(viewingOrder)}
                    className="admin-secondary-button flex items-center gap-2"
                  >
                    <XCircle size={16} />
                    Reject Order
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAccept(viewingOrder)}
                    disabled={processingId === getOrderId(viewingOrder)}
                    className="admin-primary-button flex items-center gap-2"
                  >
                    <CheckCircle size={16} />
                    {processingId === getOrderId(viewingOrder)
                      ? "Processing..."
                      : "Accept Order"}
                  </button>
                </>
              )}

              {viewingOrder && NEXT_STATUS[viewingOrder.status] && (
                <button
                  type="button"
                  onClick={() => handleNextStatus(viewingOrder)}
                  disabled={processingId === getOrderId(viewingOrder)}
                  className="admin-primary-button"
                >
                  {processingId === getOrderId(viewingOrder)
                    ? "Updating..."
                    : `Move to ${STATUS_LABELS[NEXT_STATUS[viewingOrder.status]]}`}
                </button>
              )}

              <button
                type="button"
                onClick={closeOrderDetails}
                className="admin-secondary-button"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderManagement;
