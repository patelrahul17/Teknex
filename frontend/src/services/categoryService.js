
import api from "./api";

const categoryService = {
  getAll: async () => {
    const { data } = await api.get("/admin/categories");
    return data;
  },

  getById: async (id) => {
    const { data } = await api.get(`/admin/categories/${id}`);
    return data;
  },

  create: async (categoryData) => {
    const { data } = await api.post("/admin/categories", categoryData);
    return data;
  },

  update: async (id, categoryData) => {
    const { data } = await api.put(`/admin/categories/${id}`, categoryData);
    return data;
  },

  delete: async (id) => {
    const { data } = await api.delete(`/admin/categories/${id}`);
    return data;
  },
};

export default categoryService;
