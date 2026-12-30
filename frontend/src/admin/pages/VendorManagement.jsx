
import { useEffect, useMemo, useState, useCallback } from "react";
import {
  Users,
  Clock,
  UserCheck,
  Ban,
  Search,
  Eye,
  Pencil,
  CheckCircle,
  XCircle,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
  Calendar,
  X,
  AlertCircle,
  Plus,
  KeyRound,
  EyeOff,
  Copy,
} from "lucide-react";
import api from "../../services/api";

const STATUS_OPTIONS = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "BLOCKED", label: "Blocked" },
];

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  address: "",
  password: "",
};

const normalizeVendor = (vendor) => ({
  ...vendor,
  id: vendor.id,
  name: vendor.name || "",
  email: vendor.email || "",
  phone: vendor.phone || "",
  address: vendor.address || "",
  status: String(vendor.status || "PENDING").toUpperCase(),
  submittedAt: vendor.submitted_at || vendor.submittedAt,
  approvedAt: vendor.approved_at || vendor.approvedAt,
  createdAt: vendor.created_at || vendor.createdAt,
  updatedAt: vendor.updated_at || vendor.updatedAt,
});

function StatusBadge({ status }) {
  const styles = {
    PENDING: "border-yellow-500/30 bg-yellow-500/10 text-yellow-400",
    APPROVED: "border-green-500/30 bg-green-500/10 text-green-400",
    REJECTED: "border-red-500/30 bg-red-500/10 text-red-400",
    BLOCKED: "border-gray-500/30 bg-gray-500/10 text-gray-400",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
        styles[status] || styles.PENDING
      }`}
    >
      {status || "PENDING"}
    </span>
  );
}

function formatDate(date) {
  if (!date) return "Not available";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function VendorManagement() {
  const [vendors, setVendors] = useState([]);
  const [activeTab, setActiveTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [viewingVendor, setViewingVendor] = useState(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ADD VENDOR FORM
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // EDIT VENDOR FORM
  const [editingVendor, setEditingVendor] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    status: "APPROVED",
    password: "",
    confirmPassword: "",
  });
  const [editError, setEditError] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);

  // ONE-TIME LOGIN CREDENTIALS
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copyMessage, setCopyMessage] = useState("");

  const loadVendors = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/vendors");

      const data = response.data?.vendors ?? response.data?.data ?? [];

      setVendors(Array.isArray(data) ? data.map(normalizeVendor) : []);
    } catch (err) {
      console.error("Failed to load vendors:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load vendors. Check the admin vendor API.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  const counts = useMemo(() => {
    const result = {
      ALL: vendors.length,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      BLOCKED: 0,
    };

    vendors.forEach((vendor) => {
      if (result[vendor.status] !== undefined) {
        result[vendor.status] += 1;
      }
    });

    return result;
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    const term = search.trim().toLowerCase();

    return vendors.filter((vendor) => {
      const matchesStatus = activeTab === "ALL" || vendor.status === activeTab;

      const matchesSearch =
        !term ||
        [
          vendor.name,
          vendor.email,
          vendor.phone,
          vendor.address,
          vendor.id,
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(term),
        );

      return matchesStatus && matchesSearch;
    });
  }, [vendors, activeTab, search]);

  // OPEN ADD VENDOR FORM
  const openAddForm = () => {
    setForm(EMPTY_FORM);
    setFormError("");
    setShowPassword(false);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowPassword(false);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // CREATE VENDOR
  const handleCreateVendor = async (event) => {
    event.preventDefault();

    setFormError("");
    setSuccess("");

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const address = form.address.trim();
    const password = form.password;

    if (!name || !email || !phone || !address || !password) {
      setFormError("Please fill in all vendor details.");
      return;
    }

    if (password.length < 6) {
      setFormError("Password must contain at least 6 characters.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await api.post("/admin/vendors", {
        name,
        email,
        phone,
        address,
        password,
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Unable to create vendor.");
      }

      const createdVendor = response.data.vendor;

      closeForm();

      setActiveTab("ALL");
      setSearch("");

      await loadVendors();

      setSuccess(
        response.data.message || "Vendor created and approved successfully.",
      );

      // Show the password only once after successful creation.
      setCreatedCredentials({
        name: createdVendor?.name || name,
        email: createdVendor?.email || email,
        password,
      });
    } catch (err) {
      console.error("Create vendor error:", err);

      setFormError(
        err.response?.data?.message ||
          err.message ||
          "Unable to create vendor.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  // OPEN EDIT VENDOR MODAL
  const openEditVendor = (vendor) => {
    setEditingVendor(vendor);
    setEditForm({
      name: vendor.name || "",
      email: vendor.email || "",
      phone: vendor.phone || "",
      address: vendor.address || "",
      status: vendor.status || "APPROVED",
      password: "",
      confirmPassword: "",
    });
    setEditError("");
    setShowEditPassword(false);
  };

  // CLOSE EDIT VENDOR MODAL
  const closeEditVendor = () => {
    setEditingVendor(null);
    setEditError("");
    setShowEditPassword(false);
  };

  // HANDLE EDIT FORM
  const handleEditFormChange = (event) => {
    const { name, value } = event.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // UPDATE VENDOR
  const handleUpdateVendor = async (event) => {
    event.preventDefault();

    setEditError("");
    setSuccess("");

    const name = editForm.name.trim();
    const email = editForm.email.trim().toLowerCase();
    const phone = editForm.phone.trim();
    const address = editForm.address.trim();
    const password = editForm.password;

    if (!name || !email || !phone || !address) {
      setEditError("Please fill in all required fields.");
      return;
    }

    if (password && password.length < 6) {
      setEditError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== editForm.confirmPassword) {
      setEditError("Passwords do not match.");
      return;
    }

    setIsUpdating(true);

    try {
      const response = await api.put(`/admin/vendors/${editingVendor.id}`, {
        name,
        email,
        phone,
        address,
        status: editForm.status,
        password: password || undefined,
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Unable to update vendor.");
      }

      const updatedVendor = normalizeVendor(response.data.vendor);

      closeEditVendor();

      setSuccess(response.data.message || "Vendor updated successfully.");

      await loadVendors();

      if (viewingVendor?.id === updatedVendor.id) {
        setViewingVendor(updatedVendor);
      }
    } catch (err) {
      console.error("Update vendor error:", err);

      setEditError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update vendor.",
      );
    } finally {
      setIsUpdating(false);
    }
  };

  // COPY LOGIN CREDENTIALS
  const copyCredentials = async () => {
    if (!createdCredentials) return;

    const credentials = [
      "TEKNEX Vendor Login Details",
      `Name: ${createdCredentials.name}`,
      `Email: ${createdCredentials.email}`,
      `Password: ${createdCredentials.password}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(credentials);
      setCopyMessage("Credentials copied successfully.");
    } catch (err) {
      console.error("Copy credentials error:", err);
      setCopyMessage("Unable to copy credentials.");
    }
  };

  const closeCredentials = () => {
    setCreatedCredentials(null);
    setCopyMessage("");
  };

  // UPDATE VENDOR STATUS
  const updateStatus = async (vendor, newStatus) => {
    const messages = {
      APPROVED: `Approve ${vendor.name}?`,
      REJECTED: `Reject ${vendor.name}'s application?`,
      BLOCKED: `Block ${vendor.name}'s access?`,
    };

    if (!window.confirm(messages[newStatus])) return;

    setActionLoading(true);
    setError("");
    setSuccess("");

    try {
      const endpoint = {
        APPROVED: `/admin/vendors/${vendor.id}/approve`,
        REJECTED: `/admin/vendors/${vendor.id}/reject`,
        BLOCKED: `/admin/vendors/${vendor.id}/block`,
      }[newStatus];

      await api.patch(endpoint);

      setSuccess(`${vendor.name} status updated to ${newStatus}.`);

      await loadVendors();

      if (viewingVendor?.id === vendor.id) {
        setViewingVendor((current) =>
          current ? { ...current, status: newStatus } : null,
        );
      }
    } catch (err) {
      console.error("Failed to update vendor status:", err);

      setError(
        err.response?.data?.message ||
          `Unable to update vendor status to ${newStatus}.`,
      );
    } finally {
      setActionLoading(false);
    }
  };

  // TABLE ACTIONS: VIEW AND EDIT ONLY
  const renderActions = (vendor) => (
    <div className="flex items-center justify-end gap-2">
      <button
        type="button"
        title="View details"
        onClick={() => setViewingVendor(vendor)}
        className="admin-vendor-icon-button"
      >
        <Eye size={16} />
      </button>

      <button
        type="button"
        title="Edit vendor"
        onClick={() => openEditVendor(vendor)}
        className="admin-vendor-icon-button"
      >
        <Pencil size={16} />
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* PAGE HEADING */}
      <div className="admin-page-heading">
        <div>
          <h1>Vendor Management</h1>
          <p>Manage vendor registrations, approvals and account status.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openAddForm}
            className="admin-primary-button flex items-center gap-2"
          >
            <Plus size={17} />
            Add Vendor
          </button>

          <button
            type="button"
            onClick={loadVendors}
            disabled={loading}
            className="admin-secondary-button flex items-center gap-2"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* SUCCESS */}
      {success && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
          {success}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="admin-vendor-stats">
        <div className="admin-vendor-stat-card">
          <div>
            <p>Total Vendors</p>
            <h2>{counts.ALL}</h2>
          </div>
          <div className="admin-vendor-stat-icon">
            <Users size={21} />
          </div>
        </div>

        <div className="admin-vendor-stat-card">
          <div>
            <p>Pending Applications</p>
            <h2>{counts.PENDING}</h2>
          </div>
          <div className="admin-vendor-stat-icon pending">
            <Clock size={21} />
          </div>
        </div>

        <div className="admin-vendor-stat-card">
          <div>
            <p>Approved Vendors</p>
            <h2>{counts.APPROVED}</h2>
          </div>
          <div className="admin-vendor-stat-icon approved">
            <UserCheck size={21} />
          </div>
        </div>

        <div className="admin-vendor-stat-card">
          <div>
            <p>Blocked Vendors</p>
            <h2>{counts.BLOCKED}</h2>
          </div>
          <div className="admin-vendor-stat-icon blocked">
            <Ban size={21} />
          </div>
        </div>
      </div>

      {/* VENDOR TABLE */}
      <div className="admin-panel admin-vendor-panel">
        <div className="admin-vendor-toolbar">
          <div className="admin-vendor-tabs">
            {STATUS_OPTIONS.map((tab) => (
              <button
                type="button"
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`admin-vendor-tab ${
                  activeTab === tab.value ? "active" : ""
                }`}
              >
                {tab.label}
                <span>{counts[tab.value]}</span>
              </button>
            ))}
          </div>

          <div className="admin-vendor-search">
            <Search size={17} />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email, phone or ID..."
            />
          </div>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-table admin-vendor-table">
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Phone</th>
                <th>Registration Date</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="admin-table-empty">
                    Loading vendors...
                  </td>
                </tr>
              ) : filteredVendors.length > 0 ? (
                filteredVendors.map((vendor) => (
                  <tr key={vendor.id}>
                    <td>
                      <div className="admin-vendor-identity">
                        <div className="admin-vendor-avatar">
                          {(vendor.name || "V").charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="font-bold text-white">
                            {vendor.name || "Not provided"}
                          </p>
                          <p className="mt-1 text-[11px] text-gray-400">
                            {vendor.email || "No email"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td>{vendor.phone || "—"}</td>

                    <td>
                      {formatDate(vendor.submittedAt || vendor.createdAt)}
                    </td>

                    <td>
                      <StatusBadge status={vendor.status} />
                    </td>

                    <td>{renderActions(vendor)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="admin-table-empty">
                    <div className="flex flex-col items-center gap-3">
                      <Users size={30} />
                      <p>
                        {search
                          ? "No vendors match your search."
                          : "No vendors found in this category."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD VENDOR MODAL */}
      {showForm && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal-card">
            <div className="admin-modal-heading">
              <div>
                <h2>Add New Vendor</h2>
                <p>
                  Create a vendor account. The account will be approved
                  immediately.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="admin-vendor-icon-button"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreateVendor}>
              <div className="admin-vendor-form-grid">
                <label>
                  Full Name
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleFormChange}
                    placeholder="Enter vendor name"
                    required
                  />
                </label>

                <label>
                  Email Address
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleFormChange}
                    placeholder="Enter email address"
                    required
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleFormChange}
                    placeholder="Enter phone number"
                    required
                  />
                </label>

                <label className="full-width">
                  Address
                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleFormChange}
                    placeholder="Enter complete address"
                    rows="3"
                    required
                  />
                </label>

                <label className="full-width">
                  <span className="flex items-center gap-2">
                    <KeyRound size={15} />
                    Permanent Password
                  </span>

                  <div className="relative mt-1">
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={handleFormChange}
                      placeholder="Set permanent vendor password"
                      minLength={6}
                      required
                      autoComplete="new-password"
                      className="w-full pr-11"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((previous) => !previous)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>

                  <span className="mt-1 block text-xs text-gray-500">
                    Minimum 6 characters.
                  </span>
                </label>
              </div>

              {formError && (
                <p className="admin-vendor-form-error mt-3">{formError}</p>
              )}

              <div className="admin-modal-actions">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={isSaving}
                  className="admin-secondary-button"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="admin-primary-button"
                >
                  {isSaving ? "Creating..." : "Create Vendor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VENDOR CREDENTIALS MODAL */}
      {createdCredentials && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal-card">
            <div className="admin-modal-heading">
              <div>
                <h2>Vendor Created Successfully</h2>
                <p>Share these login credentials with the vendor.</p>
              </div>

              <button
                type="button"
                onClick={closeCredentials}
                className="admin-vendor-icon-button"
              >
                <X size={19} />
              </button>
            </div>

            <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-4">
              <p className="mb-3 text-sm font-bold text-green-400">
                <CheckCircle size={16} className="mr-2 inline" />
                Vendor account created. Status: Approved.
              </p>

              <div className="mb-3">
                <p className="mb-1 text-xs font-semibold text-gray-400">
                  Vendor Name
                </p>
                <p className="text-sm text-white">{createdCredentials.name}</p>
              </div>

              <div className="mb-3">
                <p className="mb-1 text-xs font-semibold text-gray-400">
                  Email Address
                </p>
                <p className="break-all text-sm text-white">
                  {createdCredentials.email}
                </p>
              </div>

              <div>
                <p className="mb-1 text-xs font-semibold text-gray-400">
                  Password
                </p>
                <p className="break-all text-sm text-white">
                  {createdCredentials.password}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-yellow-400">
              Copy these credentials now. The password is not stored in readable
              form and cannot be displayed again after closing this window.
            </p>

            {copyMessage && (
              <p className="mt-3 text-xs text-green-400">{copyMessage}</p>
            )}

            <div className="admin-modal-actions">
              <button
                type="button"
                onClick={copyCredentials}
                className="admin-primary-button flex items-center gap-2"
              >
                <Copy size={16} />
                Copy Credentials
              </button>

              <button
                type="button"
                onClick={closeCredentials}
                className="admin-secondary-button"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT VENDOR MODAL */}
      {editingVendor && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal-card">
            <div className="admin-modal-heading">
              <div>
                <h2>Edit Vendor</h2>
                <p>Update vendor information and account settings.</p>
              </div>

              <button
                type="button"
                onClick={closeEditVendor}
                disabled={isUpdating}
                className="admin-vendor-icon-button"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleUpdateVendor}>
              <div className="admin-vendor-form-grid">
                <label>
                  Full Name
                  <input
                    name="name"
                    value={editForm.name}
                    onChange={handleEditFormChange}
                    placeholder="Enter vendor name"
                    required
                  />
                </label>

                <label>
                  Email Address
                  <input
                    name="email"
                    type="email"
                    value={editForm.email}
                    onChange={handleEditFormChange}
                    placeholder="Enter email address"
                    required
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    name="phone"
                    type="tel"
                    value={editForm.phone}
                    onChange={handleEditFormChange}
                    placeholder="Enter phone number"
                    required
                  />
                </label>

                <label>
                  Account Status
                  <select
                    name="status"
                    value={editForm.status}
                    onChange={handleEditFormChange}
                    required
                    className="w-full rounded-lg border border-[#39393F] bg-[#17171B] px-3 py-3 text-sm font-semibold text-white outline-none transition focus:border-[#C8102E] focus:ring-1 focus:ring-[#C8102E] [&>option]:bg-[#17171B] [&>option]:text-white"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="BLOCKED">Blocked</option>
                  </select>
                </label>

                <label className="full-width">
                  Business Address
                  <textarea
                    name="address"
                    value={editForm.address}
                    onChange={handleEditFormChange}
                    placeholder="Enter complete address"
                    rows="3"
                    required
                  />
                </label>

                <div className="full-width border-t border-[#39393F] pt-4">
                  <h3 className="mb-1 flex items-center gap-2 font-semibold text-white">
                    <KeyRound size={16} />
                    Change Password
                  </h3>
                  <p className="mb-3 text-xs text-gray-400">
                    Leave both password fields blank to keep the existing
                    password unchanged.
                  </p>
                </div>

                <label className="full-width">
                  New Password
                  <div className="relative mt-1">
                    <input
                      name="password"
                      type={showEditPassword ? "text" : "password"}
                      value={editForm.password}
                      onChange={handleEditFormChange}
                      placeholder="Enter new password"
                      minLength={6}
                      autoComplete="new-password"
                      className="w-full pr-11"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowEditPassword((previous) => !previous)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                      aria-label={
                        showEditPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showEditPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>
                </label>

                <label className="full-width">
                  Confirm New Password
                  <input
                    name="confirmPassword"
                    type={showEditPassword ? "text" : "password"}
                    value={editForm.confirmPassword}
                    onChange={handleEditFormChange}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                  />
                </label>
              </div>

              {editError && (
                <p className="admin-vendor-form-error mt-3">{editError}</p>
              )}

              <div className="admin-modal-actions">
                <button
                  type="button"
                  onClick={closeEditVendor}
                  disabled={isUpdating}
                  className="admin-secondary-button"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isUpdating}
                  className="admin-primary-button"
                >
                  {isUpdating ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VENDOR DETAILS MODAL */}
      {viewingVendor && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal-card admin-vendor-details">
            <div className="admin-modal-heading">
              <div>
                <h2>Vendor Details</h2>
                <p>Information submitted by this vendor.</p>
              </div>

              <button
                type="button"
                onClick={() => setViewingVendor(null)}
                className="admin-vendor-icon-button"
              >
                <X size={19} />
              </button>
            </div>

            <div className="admin-vendor-detail-profile">
              <div className="admin-vendor-detail-avatar">
                {(viewingVendor.name || "V").charAt(0).toUpperCase()}
              </div>

              <div>
                <h3>{viewingVendor.name}</h3>
                <div className="mt-2">
                  <StatusBadge status={viewingVendor.status} />
                </div>
              </div>
            </div>

            <div className="admin-vendor-detail-list">
              <div>
                <Mail size={17} />
                <span>{viewingVendor.email || "Not provided"}</span>
              </div>

              <div>
                <Phone size={17} />
                <span>{viewingVendor.phone || "Not provided"}</span>
              </div>

              <div>
                <MapPin size={17} />
                <span>{viewingVendor.address || "Not provided"}</span>
              </div>

              <div>
                <Calendar size={17} />
                <span>
                  Registered:{" "}
                  {formatDate(
                    viewingVendor.submittedAt || viewingVendor.createdAt,
                  )}
                </span>
              </div>

              {viewingVendor.approvedAt && (
                <div>
                  <CheckCircle size={17} />
                  <span>Approved: {formatDate(viewingVendor.approvedAt)}</span>
                </div>
              )}
            </div>

            <div className="admin-modal-actions">
              {viewingVendor.status === "PENDING" && (
                <>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => updateStatus(viewingVendor, "REJECTED")}
                    className="admin-secondary-button"
                  >
                    Reject
                  </button>

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => updateStatus(viewingVendor, "APPROVED")}
                    className="admin-primary-button"
                  >
                    Approve
                  </button>
                </>
              )}

              {viewingVendor.status === "APPROVED" && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => updateStatus(viewingVendor, "BLOCKED")}
                  className="admin-danger-button"
                >
                  Block Vendor
                </button>
              )}

              {(viewingVendor.status === "BLOCKED" ||
                viewingVendor.status === "REJECTED") && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => updateStatus(viewingVendor, "APPROVED")}
                  className="admin-primary-button"
                >
                  Reactivate Vendor
                </button>
              )}

              <button
                type="button"
                onClick={() => setViewingVendor(null)}
                className="admin-secondary-button"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VendorManagement;
