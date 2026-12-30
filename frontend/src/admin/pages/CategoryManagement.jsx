
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  X,
  Tags,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";

const emptyForm = {
  name: "",
  status: "ACTIVE",
};

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

const normalizeCategory = (category) => ({
  ...category,
  id: category.id,
  name: category.name || "",
  status: String(category.status || "ACTIVE").toUpperCase(),
  createdAt: category.createdAt || category.created_at || null,
  updatedAt: category.updatedAt || category.updated_at || null,
});

function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [viewingCategory, setViewingCategory] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [error, setError] = useState("");
  const [pageError, setPageError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const loadCategories = async () => {
    try {
      setLoading(true);
      setPageError("");

      const response = await api.get("/admin/categories");

      const data =
        response.data?.categories ||
        response.data?.data ||
        response.data;

      setCategories(
        Array.isArray(data) ? data.map(normalizeCategory) : []
      );
    } catch (err) {
      console.error("Unable to load categories:", err);
      setPageError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const filteredCategories = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return categories.filter((category) =>
      category.name.toLowerCase().includes(searchText)
    );
  }, [categories, search]);

  const counts = {
    total: categories.length,
    active: categories.filter(
      (category) => category.status === "ACTIVE"
    ).length,
    inactive: categories.filter(
      (category) => category.status === "INACTIVE"
    ).length,
  };

  const openAddForm = () => {
    setEditingCategory(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  };

  const openEditForm = (category) => {
    setEditingCategory(category);

    setForm({
      name: category.name || "",
      status: category.status || "ACTIVE",
    });

    setError("");
    setShowForm(true);
    setViewingCategory(null);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingCategory(null);
    setForm(emptyForm);
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const name = form.name.trim();

    if (!name) {
      setError("Please enter a category name.");
      return;
    }

    const duplicate = categories.some(
      (category) =>
        category.name.toLowerCase() === name.toLowerCase() &&
        String(category.id) !== String(editingCategory?.id)
    );

    if (duplicate) {
      setError("This category already exists.");
      return;
    }

    const payload = {
      name,
      status: form.status,
    };

    try {
      setSaving(true);

      if (editingCategory) {
        await api.put(
          `/admin/categories/${editingCategory.id}`,
          payload
        );
      } else {
        await api.post("/admin/categories", payload);
      }

      await loadCategories();
      closeForm();
    } catch (err) {
      console.error("Unable to save category:", err);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(category.id);
      setPageError("");

      await api.delete(`/admin/categories/${category.id}`);

      setCategories((previous) =>
        previous.filter(
          (item) => String(item.id) !== String(category.id)
        )
      );

      if (
        String(viewingCategory?.id) === String(category.id)
      ) {
        setViewingCategory(null);
      }
    } catch (err) {
      console.error("Unable to delete category:", err);
      setPageError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  const toggleStatus = async (category) => {
    const newStatus =
      category.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    try {
      setUpdatingStatusId(category.id);
      setPageError("");

      await api.put(`/admin/categories/${category.id}`, {
        name: category.name,
        status: newStatus,
      });

      setCategories((previous) =>
        previous.map((item) =>
          String(item.id) === String(category.id)
            ? { ...item, status: newStatus }
            : item
        )
      );

      setViewingCategory((previous) =>
        previous && String(previous.id) === String(category.id)
          ? { ...previous, status: newStatus }
          : previous
      );
    } catch (err) {
      console.error("Unable to update category status:", err);
      setPageError(getErrorMessage(err));
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      <div className="admin-page-heading">
        <div>
          <h1>Category Management</h1>
          <p>Organize your TEKNEX products into categories.</p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="admin-primary-button flex items-center gap-2"
        >
          <Plus size={17} />
          Add Category
        </button>
      </div>

      <div className="admin-vendor-stats">
        <div className="admin-vendor-stat-card">
          <div>
            <p>Total Categories</p>
            <h2>{counts.total}</h2>
          </div>
          <div className="admin-vendor-stat-icon">
            <Tags size={21} />
          </div>
        </div>

        <div className="admin-vendor-stat-card">
          <div>
            <p>Active Categories</p>
            <h2>{counts.active}</h2>
          </div>
          <div className="admin-vendor-stat-icon approved">
            <CheckCircle size={21} />
          </div>
        </div>

        <div className="admin-vendor-stat-card">
          <div>
            <p>Inactive Categories</p>
            <h2>{counts.inactive}</h2>
          </div>
          <div className="admin-vendor-stat-icon blocked">
            <AlertCircle size={21} />
          </div>
        </div>
      </div>

      <div className="admin-panel admin-vendor-panel">
        <div className="admin-vendor-toolbar">
          <div>
            <h3 className="text-base font-bold text-white">
              All Categories
            </h3>
            <p className="mt-1 text-xs text-gray-400">
              Manage product categories.
            </p>
          </div>

          <div className="admin-vendor-search">
            <Search size={17} />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search category..."
            />
          </div>
        </div>

        {pageError && (
          <div className="mx-4 mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
            {pageError}
            <button
              type="button"
              onClick={loadCategories}
              className="ml-3 underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Category Name</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="2" className="admin-table-empty">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw size={18} className="animate-spin" />
                      Loading categories...
                    </div>
                  </td>
                </tr>
              ) : filteredCategories.length > 0 ? (
                filteredCategories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#C8102E]/10 text-[#E11D48]">
                          <Tags size={18} />
                        </div>

                        <div>
                          <p className="font-bold text-white">
                            {category.name}
                          </p>

                          <button
                            type="button"
                            disabled={
                              updatingStatusId === category.id
                            }
                            onClick={() => toggleStatus(category)}
                            className={`mt-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              category.status === "ACTIVE"
                                ? "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#E11D48]"
                                : "border-[#555555] bg-[#29292E] text-gray-400"
                            }`}
                          >
                            {updatingStatusId === category.id
                              ? "Updating..."
                              : category.status === "ACTIVE"
                                ? "Active"
                                : "Inactive"}
                          </button>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          title="View category"
                          onClick={() => setViewingCategory(category)}
                          className="admin-vendor-icon-button"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          title="Edit category"
                          onClick={() => openEditForm(category)}
                          className="admin-vendor-icon-button"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title="Delete category"
                          disabled={deletingId === category.id}
                          onClick={() => deleteCategory(category)}
                          className="admin-vendor-icon-button danger"
                        >
                          {deletingId === category.id ? (
                            <RefreshCw size={16} className="animate-spin" />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="2" className="admin-table-empty">
                    <div className="flex flex-col items-center gap-3">
                      <Tags size={32} />

                      <p>
                        {search
                          ? "No categories match your search."
                          : "No categories added yet."}
                      </p>

                      {!search && (
                        <button
                          type="button"
                          onClick={openAddForm}
                          className="admin-primary-button"
                        >
                          Add Your First Category
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-vendor-footer">
          Showing {filteredCategories.length} of {categories.length} categories
        </div>
      </div>

      {showForm && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal-card">
            <div className="admin-modal-heading">
              <div>
                <h2>
                  {editingCategory ? "Edit Category" : "Add New Category"}
                </h2>
                <p>Add category information for your products.</p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="admin-vendor-icon-button"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-vendor-form-grid">
                <label className="full-width">
                  Category Name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. Mobile Accessories"
                    required
                  />
                </label>

                <label className="full-width">
                  Category Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    disabled={saving}
                    className="w-full rounded-lg border border-[#39393F] bg-[#1F1F23] px-3 py-3 text-white outline-none transition focus:border-[#C8102E] focus:ring-1 focus:ring-[#C8102E] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option
                      value="ACTIVE"
                      className="bg-[#1F1F23] text-[#E11D48]"
                    >
                      Active
                    </option>
                    <option
                      value="INACTIVE"
                      className="bg-[#1F1F23] text-gray-400"
                    >
                      Inactive
                    </option>
                  </select>
                </label>
              </div>

              {error && (
                <p className="admin-vendor-form-error mt-4">
                  {error}
                </p>
              )}

              <div className="admin-modal-actions">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="admin-secondary-button"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="admin-primary-button"
                >
                  {saving
                    ? "Saving..."
                    : editingCategory
                      ? "Save Changes"
                      : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingCategory && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal-card">
            <div className="admin-modal-heading">
              <div>
                <h2>Category Details</h2>
                <p>Category information.</p>
              </div>

              <button
                type="button"
                onClick={() => setViewingCategory(null)}
                className="admin-vendor-icon-button"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#C8102E]/10 text-[#E11D48]">
                <Tags size={25} />
              </div>

              <div>
                <h3 className="text-lg font-bold text-white">
                  {viewingCategory.name}
                </h3>

                <span
                  className={`mt-1 inline-flex rounded-full border px-3 py-1 text-[11px] font-bold ${
                    viewingCategory.status === "ACTIVE"
                      ? "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#E11D48]"
                      : "border-[#555555] bg-[#29292E] text-gray-400"
                  }`}
                >
                  {viewingCategory.status}
                </span>
              </div>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <p className="text-xs text-gray-500">Category Name</p>
                <p className="mt-1 font-semibold text-white">
                  {viewingCategory.name}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Created Date</p>
                <p className="mt-1 text-gray-300">
                  {formatDate(viewingCategory.createdAt)}
                </p>
              </div>
            </div>

            <div className="admin-modal-actions">
              <button
                type="button"
                onClick={() => openEditForm(viewingCategory)}
                className="admin-primary-button flex items-center gap-2"
              >
                <Pencil size={15} />
                Edit Category
              </button>

              <button
                type="button"
                onClick={() => setViewingCategory(null)}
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

export default CategoryManagement;
