import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  History,
  X,
  ClipboardList,
  Calendar,
  ArrowRight,
  RefreshCw,
  User,
  Store,
  Package,
  Phone,
  Mail,
  MapPin,
  Clock,
  CheckCircle,
  Truck,
  IndianRupee,
} from "lucide-react";

import api from "../../services/api";

const STATUS_LABELS = {
  RECEIVED: "Received",
  ACCEPTED: "Accepted",
  PACKED: "Packed",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  REJECTED: "Rejected",
};

const STATUS_STYLES = {
  RECEIVED: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  ACCEPTED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  PACKED: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  OUT_FOR_DELIVERY: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  DELIVERED: "bg-green-500/10 text-green-400 border-green-500/20",
  REJECTED: "bg-red-500/10 text-red-400 border-red-500/20",
};

const normalizeHistory = (item) => ({
  id: item.id,
  orderDbId: item.order_id,
  orderId: item.order_number || item.orderId || "",
  customerName: item.customer_name || "—",
  vendorName: item.vendor_name || "—",
  previousStatus: item.previous_status || item.previousStatus || "",
  newStatus: item.new_status || item.newStatus || "",
  updatedBy:
    item.admin_name ||
    item.updated_by ||
    item.updatedBy ||
    (item.new_status === "RECEIVED" ? "Vendor" : "Administrator"),
  updatedAt: item.created_at || item.updated_at || item.updatedAt,
  reason: item.reason || "",
});

function formatDate(date) {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function getOrderItemPricing(item) {
  const pricingType = String(item.pricing_type || "STANDARD").toUpperCase();

  const originalUnitPrice = Number(
    item.original_unit_price ??
      item.original_price ??
      item.price ??
      item.unit_price ??
      0,
  );

  const finalUnitPrice = Number(
    item.unit_price ??
      item.final_unit_price ??
      item.bulk_price ??
      originalUnitPrice,
  );

  const discountPercentage =
    originalUnitPrice > 0
      ? Math.min(
          100,
          Math.max(0, (1 - finalUnitPrice / originalUnitPrice) * 100),
        )
      : 0;

  return {
    pricingType,
    originalUnitPrice,
    finalUnitPrice,
    discountPercentage,
    discountLabel:
      pricingType === "BULK"
        ? "Bulk price applied"
        : `${discountPercentage.toFixed(2)}%`,
    lineTotal: Number(
      item.line_total ?? item.total_price ?? item.subtotal ?? 0,
    ),
  };
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-bold ${
        STATUS_STYLES[status] ||
        "border-gray-500/20 bg-gray-500/10 text-gray-400"
      }`}
    >
      {STATUS_LABELS[status] || status || "Unknown"}
    </span>
  );
}

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 rounded-lg bg-[#29292E] p-2 text-gray-400">
        <Icon size={16} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-white">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function OrderDetailsModal({ record, details, loading, onClose }) {
  const order = details?.order;
  const items = details?.items || [];
  const history = details?.history || [];

  const timeline = useMemo(() => {
    const events = history.map((item) => ({
      id: item.id,
      status: item.new_status,
      previousStatus: item.previous_status,
      reason: item.reason,
      updatedBy:
        item.admin_name ||
        item.updated_by ||
        (item.new_status === "RECEIVED" ? "Vendor" : "Administrator"),
      createdAt: item.created_at,
    }));

    // If the initial RECEIVED history record is missing,
    // use the actual order creation timestamp.
    const hasReceivedEvent = events.some(
      (event) => event.status === "RECEIVED",
    );

    if (order?.created_at && !hasReceivedEvent) {
      events.push({
        id: "order-created",
        status: "RECEIVED",
        previousStatus: null,
        reason: "Order placed",
        updatedBy: "Vendor",
        createdAt: order.created_at,
      });
    }

    return events.sort((a, b) => {
      return new Date(a.createdAt) - new Date(b.createdAt);
    });
  }, [history, order?.created_at]);

  if (!record) return null;

  return (
    <div className="admin-modal-backdrop z-50" onClick={onClose}>
      <div
        className="admin-modal-card w-full max-w-4xl max-h-[90vh] overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-modal-heading bg-[#1C1C20]">
          <div>
            <h2>Order Details</h2>
            <p>Order {record.orderId}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="admin-vendor-icon-button"
            title="Close"
          >
            <X size={19} />
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-gray-400">
            Loading complete order details...
          </div>
        ) : !order ? (
          <div className="py-12 text-center text-sm text-red-400">
            Unable to load order details. Please close and try again.
          </div>
        ) : (
          <div className="space-y-7 p-5">
            {/* ORDER SUMMARY */}
            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Order Summary
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Basic order information
                  </p>
                </div>

                <StatusBadge status={order.status} />
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#39393F] bg-[#222226] p-4 sm:grid-cols-2 lg:grid-cols-3">
                <DetailItem
                  icon={ClipboardList}
                  label="Order Number"
                  value={order.order_number}
                />

                <DetailItem
                  icon={Calendar}
                  label="Order Placed On"
                  value={formatDate(order.created_at)}
                />

                <DetailItem
                  icon={Package}
                  label="Total Products / Items"
                  value={order.total_items}
                />

                <DetailItem
                  icon={Package}
                  label="Total Quantity"
                  value={items.reduce(
                    (total, item) => total + Number(item.quantity || 0),
                    0,
                  )}
                />

                <DetailItem
                  icon={IndianRupee}
                  label="Subtotal"
                  value={formatCurrency(order.subtotal)}
                />

                <DetailItem
                  icon={IndianRupee}
                  label="Total Order Amount"
                  value={formatCurrency(order.total_amount)}
                />
              </div>
            </section>

            {/* VENDOR DETAILS */}
            <section>
              <div className="mb-3 flex items-center gap-2">
                <Store size={18} className="text-red-500" />
                <h3 className="text-base font-bold text-white">
                  Vendor Details
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#39393F] bg-[#222226] p-4 sm:grid-cols-2">
                <DetailItem
                  icon={User}
                  label="Vendor Name"
                  value={order.vendor_name}
                />

                <DetailItem
                  icon={Mail}
                  label="Vendor Email"
                  value={order.vendor_email}
                />

                <DetailItem
                  icon={Phone}
                  label="Vendor Phone"
                  value={order.vendor_phone}
                />

                <DetailItem
                  icon={MapPin}
                  label="Vendor Address"
                  value={order.vendor_address}
                />
              </div>
            </section>

            {/* CUSTOMER DETAILS */}
            <section>
              <div className="mb-3 flex items-center gap-2">
                <User size={18} className="text-red-500" />
                <h3 className="text-base font-bold text-white">
                  Ordered By / Customer Details
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#39393F] bg-[#222226] p-4 sm:grid-cols-2">
                <DetailItem
                  icon={User}
                  label="Customer Name"
                  value={order.customer_name}
                />

                <DetailItem
                  icon={Mail}
                  label="Customer Email"
                  value={order.customer_email}
                />

                <DetailItem
                  icon={Phone}
                  label="Customer Phone"
                  value={order.customer_phone}
                />

                <DetailItem
                  icon={MapPin}
                  label="Delivery Address"
                  value={order.customer_address}
                />
              </div>
            </section>

            {/* ORDERED PRODUCTS */}
            <section>
              <div className="mb-3 flex items-center gap-2">
                <Package size={18} className="text-red-500" />
                <h3 className="text-base font-bold text-white">
                  Ordered Products ({items.length})
                </h3>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#39393F]">
                <table className="w-full min-w-[1150px] text-left text-sm">
                  <thead className="bg-[#29292E] text-xs uppercase text-gray-400">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Model Number</th>
                      <th className="px-4 py-3 text-center">Order Quantity</th>
                      <th className="px-4 py-3 text-center">
                        Accepted Quantity
                      </th>
                      <th className="px-4 py-3 text-right">
                        Original Unit Price
                      </th>
                      <th className="px-4 py-3 text-center">Discount %</th>
                      <th className="px-4 py-3 text-right">Final Unit Price</th>
                      <th className="px-4 py-3 text-right">Product Total</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#39393F]">
                    {items.length > 0 ? (
                      items.map((item, index) => {
                        const pricing = getOrderItemPricing(item);

                        const accepted = [
                          "ACCEPTED",
                          "PACKED",
                          "OUT_FOR_DELIVERY",
                          "DELIVERED",
                        ].includes(String(order.status || "").toUpperCase());

                        const rejected =
                          String(order.status || "").toUpperCase() ===
                          "REJECTED";

                        return (
                          <tr key={item.id || index}>
                            <td className="px-4 py-3 font-semibold text-white">
                              {item.product_name || item.name || "—"}
                            </td>

                            <td className="px-4 py-3 text-gray-400">
                              {item.model_number ||
                                item.modelNo ||
                                item.code ||
                                "—"}
                            </td>

                            <td className="px-4 py-3 text-center text-white">
                              {item.quantity ?? "—"}
                            </td>

                            <td className="px-4 py-3 text-center text-white">
                              {accepted ? (
                                <span className="font-semibold text-green-400">
                                  {item.accepted_quantity ?? "—"}
                                </span>
                              ) : rejected ? (
                                "—"
                              ) : (
                                <span className="font-semibold text-yellow-400">
                                  Pending
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3 text-right text-gray-300">
                              {formatCurrency(pricing.originalUnitPrice)}
                            </td>

                            <td className="px-4 py-3 text-center">
                              {accepted ? (
                                <span
                                  className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                                    pricing.pricingType === "BULK"
                                      ? "bg-blue-500/10 text-blue-400"
                                      : "bg-green-500/10 text-green-400"
                                  }`}
                                >
                                  {pricing.discountLabel}
                                </span>
                              ) : rejected ? (
                                "—"
                              ) : (
                                <span className="text-gray-500">Pending</span>
                              )}
                            </td>

                            <td className="px-4 py-3 text-right font-semibold text-white">
                              {accepted ? (
                                formatCurrency(pricing.finalUnitPrice)
                              ) : rejected ? (
                                "—"
                              ) : (
                                <span className="text-yellow-400">Pending</span>
                              )}
                            </td>

                            <td className="px-4 py-3 text-right font-semibold text-white">
                              {accepted ? (
                                formatCurrency(pricing.lineTotal)
                              ) : rejected ? (
                                formatCurrency(0)
                              ) : (
                                <span className="text-yellow-400">Pending</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan="8"
                          className="px-4 py-8 text-center text-gray-500"
                        >
                          No product details found.
                        </td>
                      </tr>
                    )}
                  </tbody>

                  {items.length > 0 && (
                    <tfoot className="bg-[#29292E]">
                      <tr>
                        <td
                          colSpan="7"
                          className="px-4 py-3 text-right font-bold text-white"
                        >
                          Total Amount
                        </td>

                        <td className="px-4 py-3 text-right font-bold text-red-400">
                          {formatCurrency(order.total_amount)}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>

              <p className="mt-2 text-xs text-gray-500">
                Accepted orders show the accepted quantity, applied discount,
                final unit price and product total. Pending orders show pricing
                details after administrator acceptance.
              </p>
            </section>

            {/* ORDER TIMELINE */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <Clock size={18} className="text-red-500" />
                <h3 className="text-base font-bold text-white">
                  Order Timeline
                </h3>
              </div>

              {timeline.length > 0 ? (
                <div className="relative ml-3 space-y-0 border-l border-[#48484F]">
                  {timeline.map((event, index) => {
                    const isDelivered = event.status === "DELIVERED";
                    const isRejected = event.status === "REJECTED";

                    return (
                      <div
                        key={event.id || `${event.status}-${index}`}
                        className="relative pb-6 pl-7 last:pb-0"
                      >
                        <div
                          className={`absolute -left-[13px] top-0 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1C1C20] ${
                            isDelivered
                              ? "bg-green-500"
                              : isRejected
                                ? "bg-red-500"
                                : "bg-[#C8102E]"
                          }`}
                        >
                          {isDelivered ? (
                            <CheckCircle size={13} className="text-white" />
                          ) : event.status === "OUT_FOR_DELIVERY" ? (
                            <Truck size={13} className="text-white" />
                          ) : (
                            <span className="text-[10px] font-bold text-white">
                              {index + 1}
                            </span>
                          )}
                        </div>

                        <div className="rounded-xl border border-[#39393F] bg-[#222226] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-bold text-white">
                                {event.status === "RECEIVED"
                                  ? "Order Placed"
                                  : STATUS_LABELS[event.status] || event.status}
                              </h4>
                              <StatusBadge status={event.status} />
                            </div>

                            <span className="text-xs text-gray-400">
                              {formatDate(event.createdAt)}
                            </span>
                          </div>

                          {event.previousStatus && (
                            <p className="mt-2 text-xs text-gray-400">
                              Previous status:{" "}
                              {STATUS_LABELS[event.previousStatus] ||
                                event.previousStatus}
                            </p>
                          )}

                          <p className="mt-2 text-xs text-gray-400">
                            Updated by:{" "}
                            <span className="font-semibold text-gray-200">
                              {event.updatedBy}
                            </span>
                          </p>

                          {event.reason && (
                            <p className="mt-2 text-sm text-gray-300">
                              {event.reason}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-[#39393F] bg-[#222226] p-5 text-center text-sm text-gray-500">
                  No order timeline records found.
                </div>
              )}
            </section>

            {/* LAST UPDATED */}
            <div className="flex items-center justify-between border-t border-[#39393F] pt-4 text-xs text-gray-500">
              <span>Last order update</span>
              <span>{formatDate(order.updated_at)}</span>
            </div>
          </div>
        )}

        <div className="admin-modal-actions sticky bottom-0 border-t border-[#39393F] bg-[#1C1C20]">
          <button
            type="button"
            onClick={onClose}
            className="admin-secondary-button"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function OrderHistory() {
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [orderDetails, setOrderDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/order-history");

      const rows = Array.isArray(response.data?.history)
        ? response.data.history
        : [];

      setHistory(rows.map(normalizeHistory));
    } catch (requestError) {
      console.error("Unable to load order history:", requestError);

      setError(
        requestError.response?.data?.message ||
          "Unable to load order history. Please try again.",
      );

      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const counts = useMemo(
    () => ({
      total: history.length,
      accepted: history.filter((item) => item.newStatus === "ACCEPTED").length,
      delivered: history.filter((item) => item.newStatus === "DELIVERED")
        .length,
      rejected: history.filter((item) => item.newStatus === "REJECTED").length,
    }),
    [history],
  );

  const filteredHistory = useMemo(() => {
    const query = search.trim().toLowerCase();

    return history.filter((item) => {
      const matchesFilter =
        activeFilter === "ALL" || item.newStatus === activeFilter;

      const matchesSearch = [
        item.orderId,
        item.customerName,
        item.vendorName,
        item.updatedBy,
        item.previousStatus,
        item.newStatus,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query),
      );

      return matchesFilter && matchesSearch;
    });
  }, [history, search, activeFilter]);

  const filters = [
    { label: "All", value: "ALL" },
    { label: "Accepted", value: "ACCEPTED" },
    { label: "Packed", value: "PACKED" },
    { label: "Out for Delivery", value: "OUT_FOR_DELIVERY" },
    { label: "Delivered", value: "DELIVERED" },
    { label: "Rejected", value: "REJECTED" },
  ];

  const openRecord = async (record) => {
    setSelectedRecord(record);
    setOrderDetails(null);
    setDetailsLoading(true);

    try {
      const response = await api.get(
        `/admin/order-history/${record.orderDbId}`,
      );

      setOrderDetails({
        order: response.data?.order || null,
        items: Array.isArray(response.data?.items) ? response.data.items : [],
        history: Array.isArray(response.data?.history)
          ? response.data.history
          : [],
      });
    } catch (requestError) {
      console.error("Unable to load order details:", requestError);
      setOrderDetails(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDetails = () => {
    setSelectedRecord(null);
    setOrderDetails(null);
    setDetailsLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="admin-page-heading">
        <div>
          <h1>Order History</h1>
          <p>Track order status changes and complete order activity.</p>
        </div>

        <button
          type="button"
          onClick={loadHistory}
          disabled={loading}
          className="admin-secondary-button flex items-center gap-2 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh History
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Total Activities</p>
              <h2>{counts.total}</h2>
            </div>

            <div className="admin-stat-icon">
              <History size={23} />
            </div>
          </div>

          <span>Total recorded status changes</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Accepted Orders</p>
              <h2>{counts.accepted}</h2>
            </div>

            <div className="admin-stat-icon">
              <ClipboardList size={23} />
            </div>
          </div>

          <span>Orders accepted by admin</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Delivered Orders</p>
              <h2>{counts.delivered}</h2>
            </div>

            <div className="admin-stat-icon">
              <Calendar size={23} />
            </div>
          </div>

          <span>Orders marked delivered</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Rejected Orders</p>
              <h2>{counts.rejected}</h2>
            </div>

            <div className="admin-stat-icon">
              <X size={23} />
            </div>
          </div>

          <span>Orders rejected by admin</span>
        </div>
      </div>

      <section className="admin-panel admin-inventory-panel">
        <div className="admin-inventory-heading">
          <div>
            <h3>Order Activity Log</h3>
            <p>Every recorded order status update.</p>
          </div>

          <div className="admin-vendor-search">
            <Search size={17} />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order, customer, vendor..."
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#39393F] px-5 py-4">
          {filters.map((filter) => (
            <button
              type="button"
              key={filter.value}
              onClick={() => setActiveFilter(filter.value)}
              className={`rounded-lg px-3 py-2 text-xs font-bold ${
                activeFilter === filter.value
                  ? "bg-[#C8102E] text-white"
                  : "bg-[#29292E] text-gray-400 hover:text-white"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Customer</th>
                <th>Vendor</th>
                <th>Previous Status</th>
                <th>New Status</th>
                <th>Updated By</th>
                <th>Date &amp; Time</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="admin-table-empty">
                    Loading order history...
                  </td>
                </tr>
              ) : filteredHistory.length > 0 ? (
                filteredHistory.map((record) => (
                  <tr key={record.id}>
                    <td className="font-mono font-bold text-white">
                      {record.orderId || "—"}
                    </td>

                    <td>{record.customerName || "—"}</td>

                    <td>{record.vendorName || "—"}</td>

                    <td>
                      <StatusBadge status={record.previousStatus} />
                    </td>

                    <td>
                      <div className="flex items-center gap-2">
                        <ArrowRight size={14} className="text-gray-500" />

                        <StatusBadge status={record.newStatus} />
                      </div>
                    </td>

                    <td>{record.updatedBy || "Administrator"}</td>

                    <td>{formatDate(record.updatedAt)}</td>

                    <td>
                      <button
                        type="button"
                        onClick={() => openRecord(record)}
                        className="admin-vendor-icon-button"
                        title="View complete order details"
                      >
                        <History size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="admin-table-empty">
                    <div className="flex flex-col items-center gap-3">
                      <History size={32} />

                      <p>
                        {search
                          ? "No matching history records found."
                          : "No order history available yet."}
                      </p>

                      <span className="text-xs text-gray-500">
                        Order status changes will appear here.
                      </span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-vendor-footer">
          Showing {filteredHistory.length} of {history.length} activities
        </div>
      </section>

      {selectedRecord && (
        <OrderDetailsModal
          record={selectedRecord}
          details={orderDetails}
          loading={detailsLoading}
          onClose={closeDetails}
        />
      )}
    </div>
  );
}

export default OrderHistory;
