
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Warehouse,
  Package,
  AlertTriangle,
  TrendingDown,
  Plus,
  Search,
  X,
  Pencil,
  History,
  Boxes,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";

const emptyForm = {
  productId: "",
  adjustmentType: "ADD",
  quantity: "",
  minimumStock: "5",
  note: "",
};

const getArray = (...values) =>
  values.find((value) => Array.isArray(value)) || [];

const normalizeProduct = (product) => ({
  id: product.id,
  name: product.name || "",
  modelNo: product.model_number || product.modelNo || "",
  category:
    product.category_name ||
    product.category ||
    product.categoryName ||
    "",
  price: product.price,
  image: product.image_url || product.image || "",
});

const normalizeInventory = (item) => ({
  productId: item.product_id ?? item.productId,
  availableStock: Number(
    item.available_stock ?? item.availableStock ?? 0
  ),
  minimumStock: Number(
    item.minimum_stock ?? item.minimumStock ?? 0
  ),
});

const normalizeMovement = (item) => ({
  id: item.id,
  productId: item.product_id ?? item.productId,
  productName:
    item.product_name || item.productName || "Unknown product",
  modelNo: item.model_number || item.modelNo || "",
  type: item.movement_type || item.type || "SET",
  quantity: Number(item.quantity || 0),
  previousStock: Number(
    item.previous_stock ?? item.previousStock ?? 0
  ),
  newStock: Number(item.new_stock ?? item.newStock ?? 0),
  note: item.note || "",
  date: item.created_at || item.date,
});

function InventoryManagement() {
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState({});
  const [movements, setMovements] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [pageError, setPageError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const [productsResponse, inventoryResponse, movementsResponse] =
        await Promise.all([
          api.get("/admin/products"),
          api.get("/admin/inventory"),
          api.get("/admin/stock-movements"),
        ]);

      const productRows = getArray(
        productsResponse.data?.products,
        productsResponse.data?.data
      );

      const inventoryRows = getArray(
        inventoryResponse.data?.inventory,
        inventoryResponse.data?.data
      );

      const movementRows = getArray(
        movementsResponse.data?.movements,
        movementsResponse.data?.stockMovements,
        movementsResponse.data?.stock_movements,
        movementsResponse.data?.history,
        movementsResponse.data?.data
      );

      setProducts(productRows.map(normalizeProduct));

      const inventoryMap = {};

      inventoryRows.forEach((item) => {
        const normalized = normalizeInventory(item);
        if (normalized.productId != null) {
          inventoryMap[normalized.productId] = {
            availableStock: normalized.availableStock,
            minimumStock: normalized.minimumStock,
          };
        }
      });

      setInventory(inventoryMap);
      setMovements(movementRows.map(normalizeMovement));
    } catch (requestError) {
      console.error("Unable to load inventory:", requestError);
      setPageError(
        requestError.response?.data?.message ||
          "Unable to load inventory. Please refresh the page."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const getStock = (productId) =>
    inventory[productId] || {
      availableStock: 0,
      minimumStock: 0,
    };

  const getStockStatus = (product) => {
    const stock = getStock(product.id);

    if (stock.availableStock <= 0) return "OUT_OF_STOCK";
    if (stock.availableStock <= stock.minimumStock) return "LOW_STOCK";

    return "IN_STOCK";
  };

  const counts = useMemo(() => {
    let lowStock = 0;
    let outOfStock = 0;

    products.forEach((product) => {
      const stock = inventory[product.id] || {
        availableStock: 0,
        minimumStock: 0,
      };

      if (stock.availableStock <= 0) {
        outOfStock += 1;
      } else if (stock.availableStock <= stock.minimumStock) {
        lowStock += 1;
      }
    });

    return {
      total: products.length,
      lowStock,
      outOfStock,
      movements: movements.length,
    };
  }, [products, inventory, movements]);

  const filteredProducts = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return products.filter((product) =>
      [product.name, product.modelNo, product.category].some((value) =>
        String(value || "").toLowerCase().includes(searchText)
      )
    );
  }, [products, search]);

  const openAdjustModal = (product = null) => {
    setEditingProduct(product);

    setForm({
      ...emptyForm,
      productId: product?.id ?? "",
      minimumStock: String(
        product ? getStock(product.id).minimumStock : 5
      ),
    });

    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingProduct(null);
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

    const quantity = Number(form.quantity);
    const minimumStock = Number(form.minimumStock);

    if (!form.productId) {
      setError("Please select a product.");
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError(
        "Please enter a valid whole-number quantity greater than zero."
      );
      return;
    }

    if (!Number.isInteger(minimumStock) || minimumStock < 0) {
      setError(
        "Minimum stock must be zero or a positive whole number."
      );
      return;
    }

    setSaving(true);

    try {
      await api.put(`/admin/inventory/${form.productId}`, {
        movement_type: form.adjustmentType,
        quantity,
        minimum_stock: minimumStock,
        note: form.note.trim(),
      });

      await loadInventory();
      closeModal();
    } catch (requestError) {
      console.error("Unable to update stock:", requestError);
      setError(
        requestError.response?.data?.message ||
          "Unable to update stock. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatPrice = (value) => {
    if (value === "" || value === null || value === undefined) {
      return "—";
    }

    const amount = Number(value);
    return Number.isFinite(amount) ? `£${amount.toFixed(2)}` : "—";
  };

  const renderStatus = (status) => {
    const styles = {
      IN_STOCK:
        "border-green-500/20 bg-green-500/10 text-green-400",
      LOW_STOCK:
        "border-yellow-500/20 bg-yellow-500/10 text-yellow-400",
      OUT_OF_STOCK:
        "border-red-500/20 bg-red-500/10 text-red-400",
    };

    const labels = {
      IN_STOCK: "In Stock",
      LOW_STOCK: "Low Stock",
      OUT_OF_STOCK: "Out of Stock",
    };

    return (
      <span
        className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-bold ${
          styles[status]
        }`}
      >
        {labels[status]}
      </span>
    );
  };

  const selectedProduct = products.find(
    (product) => String(product.id) === String(form.productId)
  );

  return (
    <div className="space-y-6">
      <div className="admin-page-heading">
        <div>
          <h1>Inventory Management</h1>
          <p>Monitor and manage your product stock.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            className="admin-secondary-button flex items-center gap-2"
          >
            <History size={17} />
            Stock History
          </button>

          <button
            type="button"
            onClick={() => openAdjustModal()}
            disabled={products.length === 0}
            className="admin-primary-button flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={17} />
            Adjust Stock
          </button>

          <button
            type="button"
            onClick={loadInventory}
            disabled={loading}
            title="Refresh inventory"
            className="admin-secondary-button"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </div>

      {pageError && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-400">
          {pageError}
        </div>
      )}

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Total Stock Items</p>
              <h2>{counts.total}</h2>
            </div>
            <div className="admin-stat-icon">
              <Package size={23} />
            </div>
          </div>
          <span>Products tracked in inventory</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Low Stock Products</p>
              <h2>{counts.lowStock}</h2>
            </div>
            <div className="admin-stat-icon">
              <AlertTriangle size={23} />
            </div>
          </div>
          <span>Products requiring replenishment</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Out of Stock</p>
              <h2>{counts.outOfStock}</h2>
            </div>
            <div className="admin-stat-icon">
              <TrendingDown size={23} />
            </div>
          </div>
          <span>Products with zero quantity</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <div>
              <p>Stock Movements</p>
              <h2>{counts.movements}</h2>
            </div>
            <div className="admin-stat-icon">
              <Warehouse size={23} />
            </div>
          </div>
          <span>Recorded stock transactions</span>
        </div>
      </div>

      <section className="admin-panel admin-inventory-panel">
        <div className="admin-inventory-heading">
          <div>
            <h3>Inventory Overview</h3>
            <p>Current stock availability by product.</p>
          </div>

          <div className="admin-vendor-search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products..."
            />
          </div>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Model</th>
                <th>Category</th>
                <th>Price (£)</th>
                <th>Available Stock</th>
                <th>Minimum Stock</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="admin-table-empty">
                    Loading inventory...
                  </td>
                </tr>
              ) : filteredProducts.length > 0 ? (
                filteredProducts.map((product) => {
                  const stock = getStock(product.id);
                  const status = getStockStatus(product);

                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                              className="h-10 w-10 rounded-lg border border-[#39393F] bg-white object-contain"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#29292E] text-gray-400">
                              <Package size={18} />
                            </div>
                          )}

                          <span className="font-bold text-white">
                            {product.name}
                          </span>
                        </div>
                      </td>

                      <td className="font-mono text-gray-300">
                        {product.modelNo || "—"}
                      </td>

                      <td>{product.category || "—"}</td>
                      <td>{formatPrice(product.price)}</td>

                      <td>
                        <span className="font-bold text-white">
                          {stock.availableStock}
                        </span>
                      </td>

                      <td>{stock.minimumStock}</td>
                      <td>{renderStatus(status)}</td>

                      <td>
                        <button
                          type="button"
                          onClick={() => openAdjustModal(product)}
                          className="admin-vendor-icon-button"
                          title="Adjust stock"
                        >
                          <Pencil size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" className="admin-table-empty">
                    <div className="flex flex-col items-center gap-3">
                      <Boxes size={32} />
                      <p>
                        {search
                          ? "No products match your search."
                          : "No products available in inventory yet."}
                      </p>
                      <span className="text-xs text-gray-500">
                        Add a product in Product Master to see it here.
                      </span>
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
      </section>

      {showModal && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal-card">
            <div className="admin-modal-heading">
              <div>
                <h2>Adjust Stock</h2>
                <p>Add, remove or update product stock quantity.</p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="admin-vendor-icon-button"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-vendor-form-grid">
                <label className="full-width">
                  Select Product *
                  <select
                    name="productId"
                    value={form.productId}
                    onChange={handleChange}
                    required
                    disabled={Boolean(editingProduct)}
                  >
                    <option value="">Select a product</option>

                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.modelNo} - {product.name}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedProduct && (
                  <div className="full-width rounded-lg border border-[#39393F] bg-[#17171B] p-3">
                    <p className="text-xs text-gray-400">
                      Current available stock
                    </p>
                    <p className="mt-1 text-xl font-bold text-white">
                      {getStock(selectedProduct.id).availableStock} pcs
                    </p>
                  </div>
                )}

                <label className="full-width">
                  Adjustment Type *
                  <select
                    name="adjustmentType"
                    value={form.adjustmentType}
                    onChange={handleChange}
                  >
                    <option value="ADD">Add Stock</option>
                    <option value="REMOVE">Remove Stock</option>
                    <option value="SET">Set Exact Stock Quantity</option>
                  </select>
                </label>

                <label className="full-width">
                  {form.adjustmentType === "SET"
                    ? "New Stock Quantity *"
                    : "Quantity *"}
                  <input
                    type="number"
                    name="quantity"
                    min="1"
                    step="1"
                    value={form.quantity}
                    onChange={handleChange}
                    placeholder="Enter quantity"
                    required
                  />
                </label>

                <label className="full-width">
                  Minimum Stock Level *
                  <input
                    type="number"
                    name="minimumStock"
                    min="0"
                    step="1"
                    value={form.minimumStock}
                    onChange={handleChange}
                    placeholder="e.g. 5"
                    required
                  />
                </label>

                <label className="full-width">
                  Note / Reason
                  <textarea
                    name="note"
                    value={form.note}
                    onChange={handleChange}
                    placeholder="Enter reason for stock adjustment..."
                    rows="3"
                  />
                </label>
              </div>

              {error && (
                <p className="admin-vendor-form-error mt-4">{error}</p>
              )}

              <div className="admin-modal-actions">
                <button
                  type="button"
                  onClick={closeModal}
                  className="admin-secondary-button"
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="admin-primary-button flex items-center gap-2 disabled:opacity-60"
                >
                  <Package size={16} />
                  {saving ? "Saving..." : "Save Stock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showHistory && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal-card max-h-[85vh] overflow-y-auto">
            <div className="admin-modal-heading">
              <div>
                <h2>Stock Movement History</h2>
                <p>Review all stock adjustments.</p>
              </div>

              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="admin-vendor-icon-button"
              >
                <X size={19} />
              </button>
            </div>

            {movements.length > 0 ? (
              <div className="space-y-3">
                {movements.map((movement) => (
                  <div
                    key={movement.id}
                    className="rounded-xl border border-[#39393F] bg-[#17171B] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-white">
                          {movement.productName}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {movement.modelNo}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          movement.type === "ADD"
                            ? "bg-green-500/10 text-green-400"
                            : movement.type === "REMOVE"
                              ? "bg-red-500/10 text-red-400"
                              : "bg-blue-500/10 text-blue-400"
                        }`}
                      >
                        {movement.type === "ADD"
                          ? "Stock Added"
                          : movement.type === "REMOVE"
                            ? "Stock Removed"
                            : "Stock Updated"}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-gray-500">Previous</p>
                        <p className="mt-1 font-bold text-white">
                          {movement.previousStock}
                        </p>
                      </div>

                      <div>
                        <p className="text-gray-500">Change</p>
                        <p className="mt-1 font-bold text-white">
                          {movement.type === "REMOVE" ? "-" : "+"}
                          {movement.quantity}
                        </p>
                      </div>

                      <div>
                        <p className="text-gray-500">New Stock</p>
                        <p className="mt-1 font-bold text-white">
                          {movement.newStock}
                        </p>
                      </div>
                    </div>

                    {movement.note && (
                      <p className="mt-3 text-xs text-gray-400">
                        Note: {movement.note}
                      </p>
                    )}

                    <p className="mt-3 text-[11px] text-gray-500">
                      {formatDate(movement.date)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="admin-table-empty">
                <History size={30} />
                <p className="mt-3">No stock movements recorded yet.</p>
              </div>
            )}

            <div className="admin-modal-actions">
              <button
                type="button"
                onClick={() => setShowHistory(false)}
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

export default InventoryManagement;
