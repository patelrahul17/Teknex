
import { useEffect, useState, useCallback } from "react";
import {
  Package,
  Users,
  ShoppingCart,
  Clock,
  RefreshCw,
  Mail,
  Phone,
  Calendar,
} from "lucide-react";

import dashboardService from "../../services/dashboardService";
import api from "../../services/api";

function Dashboard() {
  const [summary, setSummary] = useState({
    totalProducts: 0,
    activeVendors: 0,
    totalOrders: 0,
    pendingOrders: 0,
    recentOrders: [],
    pendingVendors: 0,
  });

  const [pendingVendorList, setPendingVendorList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [vendorError, setVendorError] = useState("");

  // ================= LOAD DASHBOARD DATA =================

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setVendorError("");

      const response = await dashboardService.getSummary();

      console.log("Dashboard API response:", response);

      if (!response?.success || !response?.dashboard) {
        throw new Error(
          response?.message || "Invalid dashboard response."
        );
      }

      const data = response.dashboard;

      setSummary({
        totalProducts: Number(data.products?.total_products || 0),
        activeVendors: Number(data.vendors?.approved_vendors || 0),
        totalOrders: Number(data.orders?.total_orders || 0),
        pendingOrders: Number(data.orders?.received_orders || 0),
        recentOrders: Array.isArray(data.recentOrders)
          ? data.recentOrders
          : [],
        pendingVendors: Number(data.vendors?.pending_vendors || 0),
      });

      // FETCH ACTUAL PENDING VENDOR APPLICATIONS
      try {
        const vendorResponse = await api.get(
          "/admin/vendors?status=PENDING"
        );

        const vendors =
          vendorResponse.data?.vendors ??
          vendorResponse.data?.data ??
          [];

        setPendingVendorList(
          Array.isArray(vendors) ? vendors : []
        );
      } catch (vendorErr) {
        console.error("Pending vendors loading error:", vendorErr);

        setPendingVendorList([]);
        setVendorError(
          vendorErr.response?.data?.message ||
            "Unable to load vendor applications."
        );
      }
    } catch (err) {
      console.error("Dashboard loading error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load dashboard information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // ================= SUMMARY CARDS =================

  const summaryCards = [
    {
      title: "Total Products",
      value: summary.totalProducts,
      description: "Products in catalogue",
      icon: Package,
    },
    {
      title: "Active Vendors",
      value: summary.activeVendors,
      description: "Approved vendors",
      icon: Users,
    },
    {
      title: "Total Orders",
      value: summary.totalOrders,
      description: "All placed orders",
      icon: ShoppingCart,
    },
    {
      title: "Pending Orders",
      value: summary.pendingOrders,
      description: "Awaiting admin action",
      icon: Clock,
    },
  ];

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatAmount = (amount) =>
    `£${Number(amount || 0).toFixed(2)}`;

  return (
    <div>
      {/* PAGE HEADING */}

      <div className="admin-page-heading flex items-center justify-between">
        <div>
          <h1>Dashboard Overview</h1>
          <p>Welcome to your TEKNEX administration panel.</p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-[#34343A] px-4 py-2 text-sm font-semibold text-white transition hover:border-[#C8102E] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="mb-5 flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 p-4">
          <p className="text-sm text-red-400">{error}</p>

          <button
            type="button"
            onClick={loadDashboard}
            className="text-sm font-bold text-white hover:text-red-400"
          >
            Retry
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="admin-stats-grid">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="admin-stat-card" key={card.title}>
              <div className="admin-stat-top">
                <div>
                  <p>{card.title}</p>
                  <h2>
                    {loading
                      ? "..."
                      : card.value.toLocaleString("en-GB")}
                  </h2>
                </div>

                <div className="admin-stat-icon">
                  <Icon size={23} />
                </div>
              </div>

              <span>{card.description}</span>
            </div>
          );
        })}
      </div>

      {/* RECENT ORDERS AND VENDOR APPLICATIONS */}

      <div className="admin-dashboard-grid">
        <section className="admin-panel">
          <h3>Recent Orders</h3>

          {loading ? (
            <div className="admin-empty-state">
              <p>Loading recent orders...</p>
            </div>
          ) : summary.recentOrders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#34343A] text-gray-400">
                    <th className="px-3 py-3">Order</th>
                    <th className="px-3 py-3">Vendor</th>
                    <th className="px-3 py-3">Amount</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Date</th>
                  </tr>
                </thead>

                <tbody>
                  {summary.recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-[#34343A]"
                    >
                      <td className="px-3 py-3 font-semibold text-white">
                        {order.order_number || `#${order.id}`}
                      </td>

                      <td className="px-3 py-3 text-white">
                        {order.vendor_name || order.customer_name || "—"}
                      </td>

                      <td className="px-3 py-3 text-white">
                        {formatAmount(order.total_amount)}
                      </td>

                      <td className="px-3 py-3">
                        <span className="rounded-full bg-yellow-500/10 px-2 py-1 text-xs text-yellow-400">
                          {order.status || "—"}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-gray-400">
                        {formatDate(order.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty-state">
              <ShoppingCart size={32} />
              <p>No orders available yet.</p>
            </div>
          )}
        </section>

        {/* VENDOR APPLICATIONS */}

        <section className="admin-panel">
          <div className="mb-4 flex items-center justify-between">
            <h3>Vendor Applications</h3>

            <span className="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1 text-xs font-semibold text-yellow-400">
              {summary.pendingVendors} Pending
            </span>
          </div>

          {loading ? (
            <div className="admin-empty-state">
              <p>Loading vendor applications...</p>
            </div>
          ) : vendorError ? (
            <div className="admin-empty-state">
              <Users size={32} />
              <p className="text-red-400">{vendorError}</p>
            </div>
          ) : pendingVendorList.length > 0 ? (
            <div className="max-h-[380px] space-y-3 overflow-y-auto pr-2">
              {pendingVendorList.map((vendor) => (
                <div
                  key={vendor.id}
                  className="rounded-xl border border-[#34343A] bg-[#202025] p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C8102E]/15 font-bold text-[#C8102E]">
                        {(vendor.name || "V")
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">
                          {vendor.name || "Unknown Vendor"}
                        </p>

                        <p className="mt-1 text-xs text-yellow-400">
                          Pending Approval
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full border border-yellow-500/30 bg-yellow-500/10 px-2 py-1 text-[10px] font-semibold text-yellow-400">
                      PENDING
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#34343A] pt-3">
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Mail size={14} className="shrink-0" />
                      <span className="break-all">
                        {vendor.email || "No email provided"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Phone size={14} className="shrink-0" />
                      <span>
                        {vendor.phone || "No phone provided"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Calendar size={14} className="shrink-0" />
                      <span>
                        Registered:{" "}
                        {formatDate(
                          vendor.submitted_at || vendor.created_at
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="admin-empty-state">
              <Users size={32} />
              <p>No pending vendor applications.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Dashboard;
