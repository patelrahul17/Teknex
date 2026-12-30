
import api from "./api";

const settingsService = {
  getAll: async () => {
    const { data } = await api.get("/admin/settings");
    return data;
  },

  update: async (settingKey, settingValue) => {
    const { data } = await api.put(
      `/admin/settings/${encodeURIComponent(settingKey)}`,
      {
        setting_value: String(settingValue),
      }
    );

    return data;
  },
};

export default settingsService;
