
import api from "./api";

const vendorService = {
  getAll: async (params = {}) => {
    const { data } = await api.get("/admin/vendors", { params });
    return data;
  },

  getById: async (vendorId) => {
    const { data } = await api.get(`/admin/vendors/${vendorId}`);
    return data;
  },

  approve: async (vendorId) => {
    const { data } = await api.patch(
      `/admin/vendors/${vendorId}/approve`
    );
    return data;
  },

  reject: async (vendorId) => {
    const { data } = await api.patch(
      `/admin/vendors/${vendorId}/reject`
    );
    return data;
  },

  block: async (vendorId) => {
    const { data } = await api.patch(
      `/admin/vendors/${vendorId}/block`
    );
    return data;
  },
};

export default vendorService;
