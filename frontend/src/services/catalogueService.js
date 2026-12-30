
import api from "./api";

const catalogueService = {
  getCategories: async () => {
    const { data } = await api.get("/vendor/catalogue/categories");
    return data;
  },

  getProducts: async (params = {}) => {
    const { data } = await api.get("/vendor/catalogue/products", {
      params,
    });
    return data;
  },

  getProductById: async (productId) => {
    const { data } = await api.get(
      `/vendor/catalogue/products/${productId}`
    );
    return data;
  },
};

export default catalogueService;
