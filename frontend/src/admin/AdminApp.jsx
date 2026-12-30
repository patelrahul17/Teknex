import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import AdminLogin from "./pages/AdminLogin";
import Dashboard from "./pages/Dashboard";
import ProductMaster from "./pages/ProductMaster";
import CategoryManagement from "./pages/CategoryManagement";
import InventoryManagement from "./pages/InventoryManagement";
import VendorManagement from "./pages/VendorManagement";
import OrderManagement from "./pages/OrderManagement";
import OrderHistory from "./pages/OrderHistory";
import Settings from "./pages/Settings";

import AdminLayout from "./components/AdminLayout";
import {
  isAuthenticated,
  getCurrentUser,
} from "../services/authService";

function AdminGuard() {
  const tokenExists = isAuthenticated();
  const user = getCurrentUser();

  const isAdmin =
    tokenExists && user?.role === "ADMIN";

  return isAdmin ? (
    <AdminLayout />
  ) : (
    <Navigate to="/admin/login" replace />
  );
}

function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<AdminLogin />} />

      <Route element={<AdminGuard />}>
        <Route path="dashboard" element={<Dashboard />} />

        <Route path="products" element={<ProductMaster />} />

        <Route
          path="products/categories"
          element={<CategoryManagement />}
        />

        <Route
          path="inventory"
          element={<InventoryManagement />}
        />

        <Route path="vendors" element={<VendorManagement />} />
        <Route path="orders" element={<OrderManagement />} />
        <Route path="history" element={<OrderHistory />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route
        path="*"
        element={<Navigate to="/admin/dashboard" replace />}
      />
    </Routes>
  );
}

export default AdminApp;
