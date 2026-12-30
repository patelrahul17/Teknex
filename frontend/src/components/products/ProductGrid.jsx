
import { Search, SlidersHorizontal } from "lucide-react";
import ProductCard from "./ProductCard";

function ProductGrid({
  products = [],
  search,
  setSearch,
  category,
  setCategory,
  sort,
  setSort,
  isLoggedIn,
  onLogin,
  onAddToCart,
}) {
  // ================= CATEGORIES =================
  const categories = [
    "All",
    ...new Set(
      products
        .map((product) => product.category)
        .filter((item) => item && item.trim())
    ),
  ];

  // ================= SEARCH AND FILTER =================
  const searchText = (search || "").trim().toLowerCase();

  const filteredProducts = products.filter((product) => {
    const productName = (product.name || "").toLowerCase();
    const productModel = (product.model || "").toLowerCase();

    const searchMatch =
      productName.includes(searchText) ||
      productModel.includes(searchText);

    const categoryMatch =
      category === "All" || product.category === category;

    return searchMatch && categoryMatch;
  });

  // ================= SORT PRODUCTS =================
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sort) {
      case "name":
        return (a.name || "").localeCompare(b.name || "");

      case "model":
        return (a.model || "").localeCompare(b.model || "");

      case "low":
        return Number(a.price || 0) - Number(b.price || 0);

      case "high":
        return Number(b.price || 0) - Number(a.price || 0);

      default:
        return Number(a.id) - Number(b.id);
    }
  });

  const sortedCategories = [...categories].sort((a, b) => {
  const nameA = (typeof a === "string" ? a : a.name).toLowerCase();
  const nameB = (typeof b === "string" ? b : b.name).toLowerCase();

  if (nameA === "all") return -1;
  if (nameB === "all") return 1;

  if (nameA === "others") return 1;
  if (nameB === "others") return -1;

  return nameA.localeCompare(nameB);
});

  return (
    <section className="min-w-0">
      {/* SEARCH AND SORT TOOLBAR */}
      <div className="catalogue-toolbar">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {/* SEARCH */}
          <div className="relative min-w-0 flex-1">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search model or product"
              className="catalogue-search w-full"
              aria-label="Search products"
            />
          </div>

          {/* SORT */}
          <div className="flex w-[164px] shrink-0 items-center gap-2">
            <SlidersHorizontal
              size={16}
              className="text-gray-400"
            />

            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="catalogue-sort w-full"
              aria-label="Sort products"
            >
              <option value="default">Catalog order</option>
              <option value="low">Price: Low to high</option>
              <option value="high">Price: High to low</option>
            </select>
          </div>
        </div>

        {/* CATEGORY FILTER */}
        <div className="category-scroll mt-2 flex gap-2 overflow-x-auto pb-1">
          {sortedCategories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
              className={`catalogue-category shrink-0 ${
                category === item ? "active" : ""
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* PRODUCT COUNT */}
      <p className="catalogue-count">
        {sortedProducts.length} of {products.length} products
      </p>

      {/* PRODUCT LIST */}
      {sortedProducts.length > 0 ? (
        <div className="product-grid">
          {sortedProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isLoggedIn={isLoggedIn}
              onLogin={onLogin}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      ) : (
        /* EMPTY STATE */
        <div className="rounded-xl border border-dashed border-[#444] py-16 text-center">
          <Search
            className="mx-auto text-gray-500"
            size={32}
          />

          <h3 className="mt-3 font-bold text-white">
            No products found
          </h3>

          <p className="mt-1 text-sm text-gray-400">
            Try another product name or category.
          </p>
        </div>
      )}
    </section>
  );
}

export default ProductGrid;
