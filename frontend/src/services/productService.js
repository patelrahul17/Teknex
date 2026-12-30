
import api from "./api";

const productService = {
  getAll: async (params = {}) => {
    const { data } = await api.get("/admin/products", { params });
    return data;
  },

  getById: async (id) => {
    const { data } = await api.get(`/admin/products/${id}`);
    return data;
  },

  create: async (productData) => {
    const { data } = await api.post("/admin/products", productData);
    return data;
  },

  update: async (id, productData) => {
    const { data } = await api.put(`/admin/products/${id}`, productData);
    return data;
  },

  delete: async (id) => {
    const { data } = await api.delete(`/admin/products/${id}`);
    return data;
  },
};

export default productService;
