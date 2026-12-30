
import api from "./api";

const dashboardService = {
  getSummary: async () => {
    const { data } = await api.get("/admin/dashboard/summary");
    return data;
  },
};

export default dashboardService;
