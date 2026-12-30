
import api from "./api";

const orderHistoryService = {
  getAll: async (params = {}) => {
    const { data } = await api.get("/admin/order-history", {
      params,
    });
    return data;
  },

  getById: async (orderId) => {
    const { data } = await api.get(
      `/admin/order-history/${orderId}`
    );
    return data;
  },
};

export default orderHistoryService;
