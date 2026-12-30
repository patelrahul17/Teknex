
import { Menu, UserCircle } from "lucide-react";

function AdminHeader({ onMenuClick }) {
  return (
    <header className="admin-topbar">
      <button
        className="admin-menu-button"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu size={23} />
      </button>

      <div className="admin-topbar-title">
        <h2>Admin Dashboard</h2>
        <p>Manage your TEKNEX business</p>
      </div>

      <div className="admin-topbar-actions">
        <div className="admin-profile">
          <UserCircle size={27} />
          <span>Administrator</span>
        </div>
      </div>
    </header>
  );
}

export default AdminHeader;
