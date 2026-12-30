
import api from "./api";

export const adminLogin = async (credentials) => {
  const { data } = await api.post("/admin/auth/login", credentials);

  sessionStorage.setItem("teknexAccessToken", data.accessToken);
  sessionStorage.setItem("teknexUser", JSON.stringify(data.user));

  return data;
};

export const vendorLogin = async (credentials) => {
  const { data } = await api.post("/vendor/login", credentials);

  sessionStorage.setItem("teknexAccessToken", data.accessToken);
  sessionStorage.setItem("teknexUser", JSON.stringify(data.user));

  return data;
};

export const vendorRegister = async (vendorData) => {
  const { data } = await api.post("/vendor/register", vendorData);
  return data;
};

export const logout = async () => {
  try {
    await api.post("/session/logout");
  } finally {
    sessionStorage.removeItem("teknexAccessToken");
    sessionStorage.removeItem("teknexUser");
  }
};

export const getCurrentUser = () => {
  const user = sessionStorage.getItem("teknexUser");
  return user ? JSON.parse(user) : null;
};

export const isAuthenticated = () => {
  return !!sessionStorage.getItem("teknexAccessToken");
};
