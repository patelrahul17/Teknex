import api from "./api";

const inventoryService = {
  getAll: async (params = {}) => {
    const { data } = await api.get("/admin/inventory", { params });
    return data;
  },

  getByProduct: async (productId) => {
    const { data } = await api.get(`/admin/inventory/${productId}`);
    return data;
  },

  updateStock: async (productId, stockData) => {
    const { data } = await api.put(
      `/admin/inventory/${productId}`,
      stockData
    );
    return data;
  },
};

export default inventoryService;
