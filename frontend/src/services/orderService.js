import api from "./api";

// ================= ADMIN ORDERS =================
export const adminOrderService = {
  getAll: async (params = {}) => {
    const { data } = await api.get("/admin/orders", { params });
    return data;
  },

  getById: async (orderId) => {
    const { data } = await api.get(`/admin/orders/${orderId}`);
    return data;
  },

  updateStatus: async (orderId, statusData) => {
    const { data } = await api.patch(
      `/admin/orders/${orderId}/status`,
      statusData
    );
    return data;
  },
};

// ================= VENDOR ORDERS =================
export const vendorOrderService = {
  placeOrder: async (orderData) => {
    const { data } = await api.post("/vendor/orders", orderData);
    return data;
  },

  getAll: async (params = {}) => {
    const { data } = await api.get("/vendor/orders", { params });
    return data;
  },

  getById: async (orderId) => {
    const { data } = await api.get(`/vendor/orders/${orderId}`);
    return data;
  },
};
