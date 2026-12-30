import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Package,
  Search,
  RefreshCw,
  Eye,
  FileDown,
  X,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  ShoppingBag,
} from "lucide-react";
import api from "../../services/api";
import { downloadOrderInvoice } from "../../utils/orderInvoice";

const ORDER_STATUSES = [
  "ALL",
  "RECEIVED",
  "ACCEPTED",
  "REJECTED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const STATUS_STEPS = [
  "RECEIVED",
  "ACCEPTED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const formatAmount = (amount) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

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

const getOrderStatus = (status) => String(status || "").toUpperCase();

const isOrderAccepted = (status) =>
  ["ACCEPTED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(
    getOrderStatus(status),
  );

const getStatusStyle = (status) => {
  switch (getOrderStatus(status)) {
    case "RECEIVED":
      return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
    case "ACCEPTED":
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    case "PACKED":
      return "bg-purple-500/10 text-purple-400 border-purple-500/20";
    case "OUT_FOR_DELIVERY":
      return "bg-cyan-500/10 text-cyan-400 border-cyan-500/20";
    case "DELIVERED":
      return "bg-green-500/10 text-green-400 border-green-500/20";
    case "REJECTED":
      return "bg-red-500/10 text-red-400 border-red-500/20";
    default:
      return "bg-gray-500/10 text-gray-400 border-gray-500/20";
  }
};

const formatStatus = (status) =>
  String(status || "UNKNOWN")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${getStatusStyle(
        status,
      )}`}
    >
      {formatStatus(status)}
    </span>
  );
}

// ================= ORDER TRACKING =================

function OrderTracking({ status, history = [], orderCreatedAt }) {
  const currentStatus = getOrderStatus(status);

  const historyByStatus = useMemo(() => {
    const result = {};

    history.forEach((entry) => {
      const entryStatus = getOrderStatus(entry.new_status);

      if (entryStatus) {
        result[entryStatus] = entry;
      }
    });

    return result;
  }, [history]);

  if (currentStatus === "REJECTED") {
    const rejectedEntry = historyByStatus.REJECTED;

    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">
        <div className="flex items-center gap-2 font-bold text-red-400">
          <XCircle size={19} />
          Order rejected
        </div>

        <p className="mt-2 text-sm text-gray-400">
          This order was rejected by the administrator.
        </p>

        {rejectedEntry?.created_at && (
          <p className="mt-2 flex items-center gap-2 text-xs text-gray-400">
            <Clock size={13} />
            {formatDate(rejectedEntry.created_at)}
          </p>
        )}

        {rejectedEntry?.reason && (
          <p className="mt-2 text-xs text-gray-400">
            Reason: {rejectedEntry.reason}
          </p>
        )}
      </div>
    );
  }

  const currentIndex = STATUS_STEPS.indexOf(currentStatus);

  return (
    <div className="space-y-4">
      <h3 className="font-bold text-white">Order tracking</h3>

      <div className="space-y-4">
        {STATUS_STEPS.map((step, index) => {
          const completed = currentIndex >= index;
          const current = currentIndex === index;

          const historyEntry = historyByStatus[step];

          const stepDate =
            historyEntry?.created_at ||
            (step === "RECEIVED" ? orderCreatedAt : null);

          return (
            <div key={step} className="flex items-start gap-3">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  completed
                    ? "bg-green-500/15 text-green-400"
                    : "bg-[#303036] text-gray-500"
                }`}
              >
                {completed ? <CheckCircle2 size={17} /> : <Clock size={17} />}
              </div>

              <div className="flex-1 border-b border-[#34343A] pb-3">
                <p
                  className={`text-sm font-semibold ${
                    completed ? "text-white" : "text-gray-500"
                  }`}
                >
                  {formatStatus(step)}
                </p>

                {stepDate && (
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-400">
                    <Clock size={12} />
                    {formatDate(stepDate)}
                  </p>
                )}

                {current && (
                  <p className="mt-1 text-xs text-green-400">
                    Current order status
                  </p>
                )}

                {historyEntry?.reason && (
                  <p className="mt-1 text-xs text-gray-500">
                    Reason: {historyEntry.reason}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ================= ORDER DETAILS =================

function OrderDetails({ order, onClose }) {
  const [details, setDetails] = useState(order);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const { data } = await api.get(`/vendor/orders/${order.id}`);

        if (active && data.order) {
          setDetails(data.order);
        }
      } catch (err) {
        console.error("Order details error:", err);

        if (active) {
          setError(
            err.response?.data?.message ||
              "Unable to load complete order details.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDetails();

    return () => {
      active = false;
    };
  }, [order.id]);

  const items = details.items || [];
  const history = details.history || [];

  const accepted = isOrderAccepted(details.status);
  const rejected = getOrderStatus(details.status) === "REJECTED";

  // Calculate the accepted total from saved line totals.
  // The backend has already recalculated these when the admin accepted.
  const acceptedTotal = items.reduce((total, item) => {
    if (item.line_total === null || item.line_total === undefined) {
      return total;
    }

    return total + Number(item.line_total || 0);
  }, 0);

  const displayedTotal = accepted
    ? acceptedTotal
    : rejected
      ? 0
      : Number(details.total_amount || 0);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3">
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#39393F] bg-[#1C1C20]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#34343A] bg-[#1C1C20] p-5">
          <div>
            <h2 className="text-lg font-black text-white">Order details</h2>

            <p className="mt-1 text-xs text-gray-400">
              {details.order_number || `Order #${details.id}`}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-[#303036] hover:text-white"
            aria-label="Close order details"
          >
            <X size={21} />
          </button>
        </div>

        <div className="space-y-6 p-5">
          {loading ? (
            <p className="py-8 text-center text-gray-400">
              Loading order details...
            </p>
          ) : (
            <>
              {error && (
                <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
                  {error}
                </p>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-[#252529] p-4">
                  <p className="text-xs text-gray-400">Order number</p>
                  <p className="mt-1 font-bold text-white">
                    {details.order_number || `#${details.id}`}
                  </p>
                </div>

                <div className="rounded-xl bg-[#252529] p-4">
                  <p className="text-xs text-gray-400">Order status</p>
                  <div className="mt-2">
                    <StatusBadge status={details.status} />
                  </div>
                </div>

                <div className="rounded-xl bg-[#252529] p-4">
                  <p className="text-xs text-gray-400">Order date</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {formatDate(details.created_at)}
                  </p>
                </div>

                <div className="rounded-xl bg-[#252529] p-4">
                  <p className="text-xs text-gray-400">
                    {accepted
                      ? "Accepted order total"
                      : rejected
                        ? "Rejected order total"
                        : "Requested order total"}
                  </p>

                  <p className="mt-1 text-lg font-black text-[#C8102E]">
                    {formatAmount(displayedTotal)}
                  </p>

                  {!accepted && !rejected && (
                    <p className="mt-1 text-xs text-gray-500">
                      Final amount will be updated after admin acceptance.
                    </p>
                  )}
                </div>
              </div>

              <OrderTracking
                status={details.status}
                history={history}
                orderCreatedAt={details.created_at}
              />

              <div>
                <h3 className="mb-3 font-bold text-white">Ordered products</h3>

                {items.length ? (
                  <div className="overflow-x-auto rounded-xl border border-[#34343A]">
                    <table className="w-full min-w-[1150px] text-left text-sm">
                      <thead className="bg-[#252529] text-gray-400">
                        <tr>
                          <th className="p-3">Product</th>
                          <th className="p-3">Model</th>
                          <th className="p-3">Order Quantity</th>
                          <th className="p-3">Accepted Quantity</th>
                          <th className="p-3">Original Unit Price</th>
                          <th className="p-3">Discount %</th>
                          <th className="p-3">Final Unit Price</th>
                          <th className="p-3">Product Total</th>
                        </tr>
                      </thead>

                      <tbody>
                        {items.map((item, index) => {
                          const orderQuantity = Number(item.quantity || 0);

                          const acceptedQuantity =
                            item.accepted_quantity === null ||
                            item.accepted_quantity === undefined
                              ? null
                              : Number(item.accepted_quantity);

                          const pricingType = String(
                            item.pricing_type || "STANDARD",
                          ).toUpperCase();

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
                                  Math.max(
                                    0,
                                    (1 - finalUnitPrice / originalUnitPrice) *
                                      100,
                                  ),
                                )
                              : 0;

                          const discountLabel =
                            pricingType === "BULK"
                              ? "Bulk price applied"
                              : `${discountPercentage.toFixed(2)}%`;

                          const lineTotal = Number(
                            item.line_total ??
                              item.total_price ??
                              item.subtotal ??
                              0,
                          );

                          const modelNumber =
                            item.model_number ||
                            item.modelNo ||
                            item.model ||
                            item.code ||
                            "—";

                          return (
                            <tr
                              key={item.id || index}
                              className="border-t border-[#34343A] text-gray-300"
                            >
                              <td className="p-3 font-semibold text-white">
                                {item.product_name ||
                                  item.name ||
                                  `Product #${item.product_id}`}
                              </td>

                              <td className="p-3">{modelNumber}</td>

                              <td className="p-3">{orderQuantity}</td>

                              <td className="p-3">
                                {accepted ? (
                                  <span className="font-bold text-green-400">
                                    {acceptedQuantity ?? "—"}
                                  </span>
                                ) : rejected ? (
                                  "—"
                                ) : (
                                  <span className="font-semibold text-yellow-400">
                                    Pending
                                  </span>
                                )}
                              </td>

                              <td className="p-3">
                                {formatAmount(originalUnitPrice)}
                              </td>

                              <td className="p-3">
                                {accepted ? (
                                  <span
                                    className={
                                      pricingType === "BULK"
                                        ? "whitespace-nowrap font-semibold text-blue-400"
                                        : "font-semibold text-green-400"
                                    }
                                  >
                                    {discountLabel}
                                  </span>
                                ) : rejected ? (
                                  "—"
                                ) : (
                                  <span className="text-gray-500">Pending</span>
                                )}
                              </td>

                              <td className="p-3 font-semibold text-white">
                                {accepted ? (
                                  formatAmount(finalUnitPrice)
                                ) : rejected ? (
                                  "—"
                                ) : (
                                  <span className="text-yellow-400">
                                    Pending
                                  </span>
                                )}
                              </td>

                              <td className="p-3 font-bold text-white">
                                {accepted ? (
                                  formatAmount(lineTotal)
                                ) : rejected ? (
                                  formatAmount(0)
                                ) : (
                                  <span className="text-yellow-400">
                                    Pending
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="rounded-lg bg-[#252529] p-4 text-sm text-gray-400">
                    No product details are available.
                  </p>
                )}

                {!accepted && !rejected && (
                  <p className="mt-2 text-xs text-gray-500">
                    Accepted quantities, discounts, final unit prices and
                    product totals will appear here after the administrator
                    reviews your order.
                  </p>
                )}
              </div>

              <div>
                <h3 className="mb-3 font-bold text-white">Delivery details</h3>

                <div className="space-y-2 rounded-xl bg-[#252529] p-4 text-sm">
                  <p className="text-gray-300">
                    <span className="text-gray-500">Name: </span>
                    {details.customer_name || "—"}
                  </p>

                  <p className="text-gray-300">
                    <span className="text-gray-500">Email: </span>
                    {details.customer_email || "—"}
                  </p>

                  <p className="text-gray-300">
                    <span className="text-gray-500">Phone: </span>
                    {details.customer_phone || "—"}
                  </p>

                  <p className="text-gray-300">
                    <span className="text-gray-500">Address: </span>
                    {details.customer_address || "—"}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ================= MY ORDERS PAGE =================

function MyOrders({ onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const { data } = await api.get("/vendor/orders");

      const orderList = data.orders || data.data || [];

      setOrders(Array.isArray(orderList) ? orderList : []);
    } catch (err) {
      console.error("Vendor order history error:", err);

      setError(
        err.response?.data?.message || "Unable to load your order history.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return orders.filter((order) => {
      const status = getOrderStatus(order.status);

      const matchesStatus = statusFilter === "ALL" || status === statusFilter;

      const matchesSearch =
        !searchValue ||
        String(order.order_number || "")
          .toLowerCase()
          .includes(searchValue);

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: orders.length,
      pending: orders.filter((order) =>
        ["RECEIVED", "ACCEPTED", "PACKED", "OUT_FOR_DELIVERY"].includes(
          getOrderStatus(order.status),
        ),
      ).length,
      delivered: orders.filter(
        (order) => getOrderStatus(order.status) === "DELIVERED",
      ).length,
      rejected: orders.filter(
        (order) => getOrderStatus(order.status) === "REJECTED",
      ).length,
    }),
    [orders],
  );

  return (
    <main className="min-h-screen bg-[#111111] px-4 py-6 text-white sm:px-8">
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="rounded-lg border border-[#39393F] p-2 text-gray-300 hover:border-[#C8102E] hover:text-white"
              aria-label="Back to catalogue"
            >
              <ArrowLeft size={20} />
            </button>

            <div>
              <h1 className="text-2xl font-black sm:text-3xl">My Orders</h1>

              <p className="mt-1 text-sm text-gray-400">
                View and track all your orders.
              </p>
            </div>
          </div>

          <button
            onClick={loadOrders}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-[#39393F] px-4 py-2.5 text-sm font-bold hover:border-[#C8102E] disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: "Total orders",
              value: stats.total,
              icon: Package,
            },
            {
              label: "In progress",
              value: stats.pending,
              icon: Clock,
            },
            {
              label: "Delivered",
              value: stats.delivered,
              icon: Truck,
            },
            {
              label: "Rejected",
              value: stats.rejected,
              icon: XCircle,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-[#34343A] bg-[#1C1C20] p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-400">{item.label}</p>

                  <Icon size={19} className="text-[#C8102E]" />
                </div>

                <p className="mt-2 text-2xl font-black">
                  {loading ? "—" : item.value}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-[#34343A] bg-[#1C1C20] p-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-sm">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order number..."
              className="w-full rounded-lg border border-[#39393F] bg-[#252529] py-2.5 pl-10 pr-3 text-sm text-white outline-none focus:border-[#C8102E]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-[#39393F] bg-[#252529] px-3 py-2.5 text-sm text-white outline-none focus:border-[#C8102E]"
          >
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status === "ALL" ? "All statuses" : formatStatus(status)}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            {error}

            <button
              onClick={loadOrders}
              className="font-bold text-white underline"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-[#34343A] bg-[#1C1C20] py-16 text-center text-gray-400">
            Loading your orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-xl border border-[#34343A] bg-[#1C1C20] px-5 py-16 text-center">
            <ShoppingBag size={42} className="mx-auto text-gray-500" />

            <h3 className="mt-4 font-bold text-white">
              {orders.length === 0 ? "No orders yet" : "No matching orders"}
            </h3>

            <p className="mt-2 text-sm text-gray-400">
              {orders.length === 0
                ? "Your orders will appear here after you place an order."
                : "Try changing your search or status filter."}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#34343A] bg-[#1C1C20]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#252529] text-xs uppercase text-gray-400">
                  <tr>
                    <th className="px-5 py-4">Order number</th>
                    <th className="px-5 py-4">Order date</th>
                    <th className="px-5 py-4">Items</th>
                    <th className="px-5 py-4">Total amount</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-t border-[#34343A] hover:bg-[#252529]/60"
                    >
                      <td className="px-5 py-4 font-bold text-white">
                        {order.order_number || `#${order.id}`}
                      </td>

                      <td className="px-5 py-4 text-gray-400">
                        {formatDate(order.created_at)}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {order.total_items ?? order.totalItems ?? "—"}
                      </td>

                      <td className="px-5 py-4 font-bold text-white">
                        {formatAmount(order.total_amount)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={order.status} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-2 rounded-lg border border-[#39393F] px-3 py-2 text-xs font-bold text-white hover:border-[#C8102E] hover:text-[#C8102E]"
                          >
                            <Eye size={15} />
                            View details
                          </button>

                          {isOrderAccepted(order.status) && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const { data } = await api.get(
                                    `/vendor/orders/${order.id}`,
                                  );

                                  if (!data?.order) {
                                    throw new Error(
                                      "Unable to fetch order details.",
                                    );
                                  }

                                  downloadOrderInvoice(
                                    data.order,
                                    data.order.items || [],
                                  );
                                } catch (err) {
                                  console.error("Invoice download error:", err);
                                  setError(
                                    err.response?.data?.message ||
                                      err.message ||
                                      "Unable to download invoice.",
                                  );
                                }
                              }}
                              title="Download invoice PDF"
                              aria-label="Download invoice PDF"
                              className="rounded-lg border border-[#39393F] p-2 text-white hover:border-[#C8102E] hover:text-[#C8102E]"
                            >
                              <FileDown size={17} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {selectedOrder && (
        <OrderDetails
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </main>
  );
}

export default MyOrders;
