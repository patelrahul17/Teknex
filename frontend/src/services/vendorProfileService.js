
import api from "./api";

const vendorProfileService = {
  getProfile: async () => {
    const { data } = await api.get("/vendor/profile");
    return data;
  },

  updateProfile: async (profileData) => {
    const { data } = await api.put("/vendor/profile", profileData);
    return data;
  },
};

export default vendorProfileService;
