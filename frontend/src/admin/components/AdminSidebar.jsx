import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  Tags,
  List,
  Warehouse,
  Users,
  ShoppingCart,
  History,
  Settings,
  LogOut,
  X,
  ChevronDown,
} from "lucide-react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";

function AdminSidebar({ open, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [productMenuOpen, setProductMenuOpen] = useState(
    location.pathname.startsWith("/admin/products")
  );

  const logout = () => {
    sessionStorage.removeItem("teknexAdminDemo");
    navigate("/admin/login");
  };

  const isProductSectionActive =
    location.pathname.startsWith("/admin/products");

  const menuItems = [
    {
      label: "Dashboard",
      path: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Inventory Management",
      path: "/admin/inventory",
      icon: Warehouse,
    },
    {
      label: "Vendor Management",
      path: "/admin/vendors",
      icon: Users,
    },
    {
      label: "Order Management",
      path: "/admin/orders",
      icon: ShoppingCart,
    },
    {
      label: "Order History",
      path: "/admin/history",
      icon: History,
    },
    {
      label: "Settings",
      path: "/admin/settings",
      icon: Settings,
    },
  ];

  return (
    <>
      {open && (
        <div
          className="admin-mobile-backdrop"
          onClick={onClose}
        />
      )}

      <aside
        className={`admin-sidebar ${
          open ? "admin-sidebar-open" : ""
        }`}
      >
        {/* TEKNEX LOGO */}
        <div className="admin-sidebar-brand">
          <div className="admin-brand-logo">
            <img
              src="/teknex-logo.png"
              alt="TEKNEX"
              className="admin-logo-image"
            />

            <span className="admin-logo-subtitle">
              ADMIN PANEL
            </span>
          </div>

          <button
            className="admin-mobile-close"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-sidebar-section">
          MAIN MENU
        </div>

        <nav className="admin-sidebar-nav">
          {/* DASHBOARD */}
          <NavLink
            to="/admin/dashboard"
            onClick={onClose}
            className={({ isActive }) =>
              `admin-nav-link ${isActive ? "active" : ""}`
            }
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </NavLink>

          {/* PRODUCT MASTER */}
          <div className="admin-nav-group">
            <button
              type="button"
              onClick={() =>
                setProductMenuOpen(!productMenuOpen)
              }
              className={`admin-nav-link admin-nav-parent ${
                isProductSectionActive ? "active" : ""
              }`}
            >
              <Package size={19} />
              <span>Product Master</span>

              <ChevronDown
                size={16}
                className={`admin-nav-chevron ${
                  productMenuOpen ? "expanded" : ""
                }`}
              />
            </button>

            {productMenuOpen && (
              <div className="admin-submenu">
                <NavLink
                  to="/admin/products"
                  end
                  onClick={onClose}
                  className={({ isActive }) =>
                    `admin-subnav-link ${
                      isActive ? "active" : ""
                    }`
                  }
                >
                  <List size={16} />
                  Products
                </NavLink>

                <NavLink
                  to="/admin/products/categories"
                  onClick={onClose}
                  className={({ isActive }) =>
                    `admin-subnav-link ${
                      isActive ? "active" : ""
                    }`
                  }
                >
                  <Tags size={16} />
                  Categories
                </NavLink>
              </div>
            )}
          </div>

          {/* OTHER MENU ITEMS */}
          {menuItems.slice(1).map(
            ({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                onClick={onClose}
                className={({ isActive }) =>
                  `admin-nav-link ${
                    isActive ? "active" : ""
                  }`
                }
              >
                <Icon size={19} />
                <span>{label}</span>
              </NavLink>
            )
          )}
        </nav>

        {/* LOGOUT */}
        <div className="admin-sidebar-bottom">
          <button
            onClick={logout}
            className="admin-logout"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

export default AdminSidebar;
