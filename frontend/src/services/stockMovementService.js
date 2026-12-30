
import api from "./api";

const stockMovementService = {
  getAll: async (params = {}) => {
    const { data } = await api.get("/admin/stock-movements", {
      params,
    });
    return data;
  },
};

export default stockMovementService;
