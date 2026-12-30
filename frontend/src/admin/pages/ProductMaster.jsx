import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  X,
  ImagePlus,
  Package,
  Upload,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";

const emptyProduct = {
  modelNo: "",
  name: "",
  description: "",
  price: "",
  bulkPrice: "",
  categoryId: "",
  minOrderQuantity: "1",
  status: "ACTIVE",
};

function ProductMaster() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [viewingProduct, setViewingProduct] = useState(null);

  const [form, setForm] = useState(emptyProduct);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  // ================= IMAGE URL =================
  const getImageUrl = (image) => {
    if (!image || typeof image !== "string") return "";

    const value = image.trim().replace(/\\/g, "/");

    if (
      /^(https?:)?\/\//i.test(value) ||
      value.startsWith("data:") ||
      value.startsWith("blob:")
    ) {
      return value;
    }

    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

    const apiBase = apiUrl.replace(/\/api\/?$/i, "").replace(/\/$/, "");

    const imagePath = value.startsWith("/") ? value : `/${value}`;

    return `${apiBase}${imagePath}`;
  };

  // ================= NORMALIZE PRODUCT =================
  const normalizeProduct = (product) => ({
    id: product.id,
    modelNo: product.model_number || "",
    name: product.name || "",
    description: product.description || "",
    price: product.price ?? "",
    bulkPrice: product.bulk_price ?? "",
    categoryId: product.category_id ?? "",
    category: product.category_name || product.category || "",
    minOrderQuantity: product.minimum_order_quantity ?? 1,
    status: String(product.status || "ACTIVE").toUpperCase(),
    image: getImageUrl(product.image_url || ""),
    createdAt: product.created_at,
    updatedAt: product.updated_at,
  });

  // ================= LOAD PRODUCTS =================
  const loadProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/products");

      const productList = response.data?.products || response.data?.data || [];

      setProducts(
        Array.isArray(productList) ? productList.map(normalizeProduct) : [],
      );
    } catch (err) {
      console.error("Load products error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load products. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  // ================= LOAD CATEGORIES =================
  const loadCategories = async () => {
    try {
      const response = await api.get("/admin/categories");

      const categoryList =
        response.data?.categories || response.data?.data || [];

      setCategories(Array.isArray(categoryList) ? categoryList : []);
    } catch (err) {
      console.error("Load categories error:", err);
    }
  };

  useEffect(() => {
    loadProducts();
    loadCategories();
  }, []);

  // ================= SEARCH =================
  const filteredProducts = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return products.filter((product) =>
      [
        product.modelNo,
        product.name,
        product.description,
        product.category,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(searchText),
      ),
    );
  }, [products, search]);

  // ================= OPEN ADD FORM =================
  const openAddForm = () => {
    setEditingProduct(null);
    setForm(emptyProduct);
    setImageFile(null);
    setImagePreview("");
    setError("");
    setShowForm(true);
  };

  // ================= OPEN EDIT FORM =================
  const openEditForm = (product) => {
    setEditingProduct(product);

    setForm({
      modelNo: product.modelNo || "",
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      bulkPrice: product.bulkPrice ?? "",
      categoryId: product.categoryId ?? "",
      minOrderQuantity: String(product.minOrderQuantity || 1),
      status: product.status || "ACTIVE",
    });

    setImageFile(null);
    setImagePreview(product.image || "");
    setError("");
    setShowForm(true);
    setViewingProduct(null);
  };

  // ================= CLOSE FORM =================
  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingProduct(null);
    setForm(emptyProduct);
    setImageFile(null);
    setImagePreview("");
    setError("");
  };

  // ================= FORM INPUT =================
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ================= IMAGE UPLOAD =================
  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    if (imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setError("");
  };

  // ================= VALIDATE FORM =================
  const validateForm = () => {
    const modelNo = form.modelNo.trim();
    const name = form.name.trim();
    const price = Number(form.price);
    const bulkPrice = form.bulkPrice === "" ? null : Number(form.bulkPrice);
    const minOrderQuantity = Number(form.minOrderQuantity);

    if (!modelNo || !name || form.price === "") {
      setError("Please enter model number, product name and price.");
      return false;
    }

    if (!Number.isFinite(price) || price < 0) {
      setError("Please enter a valid product price.");
      return false;
    }

    if (bulkPrice !== null && (!Number.isFinite(bulkPrice) || bulkPrice < 0)) {
      setError("Please enter a valid bulk price.");
      return false;
    }

    if (!Number.isInteger(minOrderQuantity) || minOrderQuantity < 1) {
      setError("Minimum order quantity must be at least 1.");
      return false;
    }

    if (bulkPrice !== null && bulkPrice > price) {
      setError(
        "Bulk price should not be greater than the standard unit price.",
      );
      return false;
    }

    return true;
  };

  // ================= CREATE FORMDATA =================
  const buildProductFormData = () => {
    const data = new FormData();

    data.append("model_number", form.modelNo.trim().toUpperCase());
    data.append("name", form.name.trim());
    data.append("description", form.description.trim());
    data.append("price", String(Number(form.price)));
    data.append(
      "bulk_price",
      form.bulkPrice === "" ? "" : String(Number(form.bulkPrice)),
    );
    data.append("category_id", form.categoryId || "");
    data.append(
      "minimum_order_quantity",
      String(Number(form.minOrderQuantity)),
    );
    data.append("status", form.status);

    if (imageFile) {
      data.append("image", imageFile);
    }

    return data;
  };

  // ================= SAVE PRODUCT =================
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (saving || !validateForm()) return;

    try {
      setSaving(true);

      const productData = buildProductFormData();

      if (editingProduct) {
        await api.put(`/admin/products/${editingProduct.id}`, productData);
      } else {
        await api.post("/admin/products", productData);
      }

      await loadProducts();
      closeForm();
    } catch (err) {
      console.error("Save product error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save product. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  // ================= DELETE PRODUCT =================
  const deleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${product.name}?`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(product.id);
      setError("");

      await api.delete(`/admin/products/${product.id}`);

      setProducts((previous) =>
        previous.filter((item) => String(item.id) !== String(product.id)),
      );

      setViewingProduct(null);
    } catch (err) {
      console.error("Delete product error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to delete product. Please try again.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ================= TOGGLE STATUS =================
  const toggleStatus = async (product) => {
    const newStatus = product.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    try {
      setUpdatingStatusId(product.id);
      setError("");

      const data = new FormData();

      data.append("model_number", product.modelNo);
      data.append("name", product.name);
      data.append("description", product.description || "");
      data.append("price", String(product.price));
      data.append(
        "bulk_price",
        product.bulkPrice === "" || product.bulkPrice == null
          ? ""
          : String(product.bulkPrice),
      );
      data.append("category_id", product.categoryId || "");
      data.append(
        "minimum_order_quantity",
        String(product.minOrderQuantity || 1),
      );
      data.append("status", newStatus);

      await api.put(`/admin/products/${product.id}`, data);

      setProducts((previous) =>
        previous.map((item) =>
          String(item.id) === String(product.id)
            ? { ...item, status: newStatus }
            : item,
        ),
      );

      if (viewingProduct && String(viewingProduct.id) === String(product.id)) {
        setViewingProduct((previous) => ({
          ...previous,
          status: newStatus,
        }));
      }
    } catch (err) {
      console.error("Update product status error:", err);

      setError(
        err.response?.data?.message || "Unable to update product status.",
      );
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // ================= FORMAT PRICE =================
  const formatPrice = (value) => {
    if (value === "" || value === null || value === undefined) {
      return "—";
    }

    return `£${Number(value).toFixed(2)}`;
  };

  // ================= CATEGORY NAME =================
  const getCategoryName = (categoryId) => {
    const category = categories.find(
      (item) => String(item.id) === String(categoryId),
    );

    return category?.name || "—";
  };

  // Only active categories can be assigned to new products.
  // Keep the currently assigned inactive category visible while editing.
  const selectableCategories = categories.filter((category) => {
    const isActive =
      String(category.status || "ACTIVE").toUpperCase() === "ACTIVE";

    const isCurrentProductCategory =
      editingProduct &&
      String(category.id) === String(editingProduct.categoryId);

    return isActive || isCurrentProductCategory;
  });

  return (
    <div className="space-y-6">
      {/* PAGE HEADING */}
      <div className="admin-page-heading">
        <div>
          <h1>Product Master</h1>
          <p>Manage your TEKNEX product catalogue and pricing.</p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="admin-primary-button flex items-center gap-2"
        >
          <Plus size={17} />
          Add Product
        </button>
      </div>

      {/* ERROR MESSAGE */}
      {error && !showForm && (
        <div className="flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 p-3">
          <p className="text-sm text-red-400">{error}</p>

          <button
            type="button"
            onClick={loadProducts}
            className="text-xs font-bold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* SUMMARY */}
      <div className="admin-vendor-stats">
        <div className="admin-vendor-stat-card">
          <div>
            <p>Total Products</p>
            <h2>{products.length}</h2>
          </div>

          <div className="admin-vendor-stat-icon">
            <Package size={21} />
          </div>
        </div>

        <div className="admin-vendor-stat-card">
          <div>
            <p>Active Products</p>
            <h2>{products.filter((p) => p.status === "ACTIVE").length}</h2>
          </div>

          <div className="admin-vendor-stat-icon approved">
            <CheckCircle size={21} />
          </div>
        </div>

        <div className="admin-vendor-stat-card">
          <div>
            <p>Inactive Products</p>
            <h2>{products.filter((p) => p.status === "INACTIVE").length}</h2>
          </div>

          <div className="admin-vendor-stat-icon blocked">
            <AlertCircle size={21} />
          </div>
        </div>
      </div>

      {/* PRODUCT TABLE */}
      <div className="admin-panel admin-vendor-panel">
        <div className="admin-vendor-toolbar">
          <div>
            <h3 className="text-base font-bold text-white">All Products</h3>

            <p className="mt-1 text-xs text-gray-400">
              Manage product details and prices.
            </p>
          </div>

          <div className="admin-vendor-search">
            <Search size={17} />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search model or product..."
            />
          </div>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Model No.</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Price (£)</th>
                <th>Price for 100 pcs (£)</th>
                <th>MOQ</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="admin-table-empty">
                    <RefreshCw
                      className="mx-auto mb-2 animate-spin"
                      size={24}
                    />
                    Loading products...
                  </td>
                </tr>
              ) : filteredProducts.length > 0 ? (
                filteredProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-12 w-12 rounded-lg border border-[#39393F] bg-white object-contain"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#29292E] text-gray-500">
                          <Package size={20} />
                        </div>
                      )}
                    </td>

                    <td className="font-mono text-gray-300">
                      {product.modelNo}
                    </td>

                    <td className="font-bold text-white">{product.name}</td>

                    <td>
                      {product.category || getCategoryName(product.categoryId)}
                    </td>

                    <td className="font-semibold text-white">
                      {formatPrice(product.price)}
                    </td>

                    <td>{formatPrice(product.bulkPrice)}</td>

                    <td>{product.minOrderQuantity || 1}</td>

                    <td>
                      <button
                        type="button"
                        disabled={updatingStatusId === product.id}
                        onClick={() => toggleStatus(product)}
                        className={`rounded-full border px-3 py-1 text-[11px] font-bold disabled:opacity-50 ${
                          product.status === "ACTIVE"
                            ? "border-[#C8102E]/40 bg-[#C8102E]/10 text-red-400"
                            : "border-[#444444] bg-[#111111] text-gray-300"
                        }`}
                      >
                        {updatingStatusId === product.id
                          ? "Updating..."
                          : product.status === "ACTIVE"
                            ? "Active"
                            : "Inactive"}
                      </button>
                    </td>

                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          title="View product"
                          onClick={() => setViewingProduct(product)}
                          className="admin-vendor-icon-button"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          title="Edit product"
                          onClick={() => openEditForm(product)}
                          className="admin-vendor-icon-button"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title="Delete product"
                          disabled={deletingId === product.id}
                          onClick={() => deleteProduct(product)}
                          className="admin-vendor-icon-button danger"
                        >
                          {deletingId === product.id ? (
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
                  <td colSpan="9" className="admin-table-empty">
                    <div className="flex flex-col items-center gap-3">
                      <Package size={32} />

                      <p>
                        {search
                          ? "No products match your search."
                          : "No products added yet."}
                      </p>

                      {!search && (
                        <button
                          type="button"
                          onClick={openAddForm}
                          className="admin-primary-button"
                        >
                          Add Your First Product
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
          Showing {filteredProducts.length} of {products.length} products
        </div>
      </div>

      {/* ADD / EDIT PRODUCT MODAL */}
      {showForm && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal-card max-h-[90vh] overflow-y-auto">
            <div className="admin-modal-heading">
              <div>
                <h2>{editingProduct ? "Edit Product" : "Add New Product"}</h2>

                <p>Enter product details, images and pricing information.</p>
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
              <div className="space-y-5">
                {/* PRODUCT INFORMATION */}
                <div>
                  <h3 className="mb-3 text-sm font-bold text-white">
                    Product Information
                  </h3>

                  <div className="admin-vendor-form-grid">
                    <label>
                      Model Number *
                      <input
                        name="modelNo"
                        value={form.modelNo}
                        onChange={handleChange}
                        placeholder="e.g. TK-CC02"
                        required
                        disabled={saving}
                      />
                    </label>

                    <label>
                      Product Name *
                      <input
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="e.g. Car Charger"
                        required
                        disabled={saving}
                      />
                    </label>

                    <label>
                      Price (£) *
                      <input
                        name="price"
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.price}
                        onChange={handleChange}
                        placeholder="e.g. 3.00"
                        required
                        disabled={saving}
                      />
                    </label>

                    <label>
                      Price for 100 pcs (£)
                      <input
                        name="bulkPrice"
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.bulkPrice}
                        onChange={handleChange}
                        placeholder="e.g. 3.80"
                        disabled={saving}
                      />
                    </label>

                    <label className="full-width">
                      Product Description
                      <textarea
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        placeholder="Enter product description..."
                        rows="3"
                        disabled={saving}
                      />
                    </label>
                  </div>
                </div>

                {/* PRODUCT IMAGE */}
                <div>
                  <h3 className="mb-3 text-sm font-bold text-white">
                    Product Image
                  </h3>

                  <label className="flex min-h-[150px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#39393F] bg-[#17171B] p-4 text-center transition hover:border-[#C8102E]">
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Product preview"
                        className="max-h-36 max-w-full rounded-lg object-contain"
                      />
                    ) : (
                      <>
                        <ImagePlus size={32} className="text-gray-400" />

                        <span className="text-sm font-semibold text-gray-300">
                          Upload Product Image
                        </span>

                        <span className="text-xs text-gray-500">
                          PNG, JPG or WEBP (Maximum 5 MB)
                        </span>
                      </>
                    )}

                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageChange}
                      className="hidden"
                      disabled={saving}
                    />
                  </label>

                  {imagePreview && (
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-gray-400">
                        {imageFile?.name || "Existing product image"}
                      </span>

                      {imageFile && (
                        <button
                          type="button"
                          onClick={() => {
                            if (imagePreview.startsWith("blob:")) {
                              URL.revokeObjectURL(imagePreview);
                            }

                            setImageFile(null);
                            setImagePreview(editingProduct?.image || "");
                          }}
                          className="text-xs font-semibold text-red-400 hover:text-red-300"
                        >
                          Remove Selected Image
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* ADDITIONAL INFORMATION */}
                <div>
                  <h3 className="mb-3 text-sm font-bold text-white">
                    Additional Information
                  </h3>

                  <div className="admin-vendor-form-grid">
                    <label>
                      Category
                      <select
                        name="categoryId"
                        value={form.categoryId}
                        onChange={handleChange}
                        disabled={saving}
                        className="w-full rounded-lg border border-[#39393F] bg-[#1F1F23] px-3 py-3 text-white outline-none transition focus:border-[#C8102E] focus:ring-1 focus:ring-[#C8102E] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <option value="" className="bg-[#1F1F23] text-gray-400">
                          Select category
                        </option>

                        {selectableCategories.map((category) => {
                          const isInactive =
                            String(
                              category.status || "ACTIVE",
                            ).toUpperCase() !== "ACTIVE";

                          return (
                            <option
                              key={category.id}
                              value={category.id}
                              className="bg-[#1F1F23] text-white"
                            >
                              {category.name}
                              {isInactive ? " (Inactive - existing)" : ""}
                            </option>
                          );
                        })}
                      </select>
                    </label>

                    <label>
                      Minimum Order Quantity
                      <input
                        name="minOrderQuantity"
                        type="number"
                        min="1"
                        step="1"
                        value={form.minOrderQuantity}
                        onChange={handleChange}
                        placeholder="e.g. 1"
                        required
                        disabled={saving}
                      />
                    </label>

                    <label>
                      Product Status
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
                </div>
              </div>

              {error && <p className="admin-vendor-form-error mt-4">{error}</p>}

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
                  className="admin-primary-button flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Upload size={16} />
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW PRODUCT MODAL */}
      {viewingProduct && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal-card">
            <div className="admin-modal-heading">
              <div>
                <h2>Product Details</h2>
                <p>Complete product information.</p>
              </div>

              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                className="admin-vendor-icon-button"
              >
                <X size={19} />
              </button>
            </div>

            {viewingProduct.image && (
              <div className="mb-5 flex justify-center rounded-xl bg-white p-4">
                <img
                  src={viewingProduct.image}
                  alt={viewingProduct.name}
                  className="max-h-48 max-w-full object-contain"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-gray-500">Model Number</p>
                <p className="mt-1 font-semibold text-white">
                  {viewingProduct.modelNo}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Product Name</p>
                <p className="mt-1 font-semibold text-white">
                  {viewingProduct.name}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Price (£)</p>
                <p className="mt-1 font-semibold text-white">
                  {formatPrice(viewingProduct.price)}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Price for 100 pcs (£)</p>
                <p className="mt-1 font-semibold text-white">
                  {formatPrice(viewingProduct.bulkPrice)}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Category</p>
                <p className="mt-1 font-semibold text-white">
                  {viewingProduct.category ||
                    getCategoryName(viewingProduct.categoryId)}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Minimum Order Quantity</p>
                <p className="mt-1 font-semibold text-white">
                  {viewingProduct.minOrderQuantity || 1}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Status</p>
                <p className="mt-1 font-semibold text-white">
                  {viewingProduct.status}
                </p>
              </div>

              <div className="col-span-2">
                <p className="text-xs text-gray-500">Description</p>
                <p className="mt-1 leading-relaxed text-gray-300">
                  {viewingProduct.description || "No description available."}
                </p>
              </div>
            </div>

            <div className="admin-modal-actions">
              <button
                type="button"
                onClick={() => openEditForm(viewingProduct)}
                className="admin-primary-button flex items-center gap-2"
              >
                <Pencil size={15} />
                Edit Product
              </button>

              <button
                type="button"
                onClick={() => setViewingProduct(null)}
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

export default ProductMaster;
