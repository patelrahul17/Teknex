import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import Header from "./components/layout/Header";
import ProductTicker from "./components/layout/ProductTicker";
import ProductGrid from "./components/products/ProductGrid";
import CartPanel from "./components/cart/CartPanel";
import LoginModal from "./components/auth/LoginModal";
import MyOrders from "./components/orders/MyOrders";

import {
  logout,
  getCurrentUser,
  isAuthenticated,
} from "./services/authService";

import catalogueService from "./services/catalogueService";

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const isOrdersPage = location.pathname === "/my-orders";

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("default");

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productError, setProductError] = useState("");

  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated());
  const [customerProfile, setCustomerProfile] = useState(getCurrentUser());

  const [loginOpen, setLoginOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [cart, setCart] = useState([]);

  // ================= LOAD PRODUCTS =================
  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoadingProducts(true);
        setProductError("");

        const response = await catalogueService.getProducts();

        const productList = response.products || response.data || [];

        const apiBase = (
          import.meta.env.VITE_API_URL || "http://localhost:5000/api"
        ).replace(/\/api\/?$/, "");

        // const apiBase = (
        //   import.meta.env.VITE_API_URL || "https://react4.myospaz.in/api"
        // ).replace(/\/api\/?$/, "");

        const formattedProducts = productList.map((product) => {
          const categoryName =
            product.category_name ||
            product.categoryName ||
            product.category?.name ||
            product.category ||
            "Uncategorized";

          let image = product.image_url || product.image || "";

          if (
            image &&
            !/^https?:\/\//i.test(image) &&
            !image.startsWith("data:")
          ) {
            image = `${apiBase}/${image.replace(/^\/+/, "")}`;
          }

          return {
            id: product.id,
            model: product.model_number || product.model || "",
            name: product.name,
            description: product.description || "",
            category: categoryName,
            price: Number(product.price || 0),
            bulkPrice:
              product.bulk_price != null
                ? Number(product.bulk_price)
                : product.bulkPrice != null
                  ? Number(product.bulkPrice)
                  : null,
            image,
            minimumOrderQuantity: Number(
              product.minimum_order_quantity || 1
            ),
          };
        });

        setProducts(formattedProducts);
      } catch (error) {
        console.error("Product catalogue error:", error);

        setProductError(
          error.response?.data?.message ||
            "Unable to load products. Please try again."
        );
      } finally {
        setLoadingProducts(false);
      }
    };

    loadProducts();
  }, []);

  // ================= AUTHENTICATION CHECK =================
  useEffect(() => {
    if (isOrdersPage && !isLoggedIn) {
      navigate("/", { replace: true });
      setLoginOpen(true);
    }
  }, [isOrdersPage, isLoggedIn, navigate]);

  // ================= CART TOTALS =================
  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        let unitPrice = Number(item.product.price);

        if (
          item.quantity >= 100 &&
          item.product.bulkPrice != null
        ) {
          unitPrice = Number(item.product.bulkPrice);
        } else if (item.quantity > 10) {
          unitPrice *= 0.95;
        }

        return sum + unitPrice * item.quantity;
      }, 0),
    [cart]
  );

  // ================= LOGIN =================
  const handleLogin = (profile) => {
    setCustomerProfile(profile || getCurrentUser());
    setIsLoggedIn(true);
    setLoginOpen(false);
  };

  // ================= LOGOUT =================
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setIsLoggedIn(false);
      setCustomerProfile(null);
      setCart([]);
      setMobileCartOpen(false);
      navigate("/", { replace: true });
    }
  };

  // ================= ADD TO CART =================
  const handleAddToCart = (product) => {
    if (!isLoggedIn) {
      setLoginOpen(true);
      return;
    }

    const minimumQuantity = Number(
      product.minimumOrderQuantity || 1
    );

    setCart((currentCart) => {
      const existingItem = currentCart.find(
        (item) => item.product.id === product.id
      );

      if (existingItem) {
        return currentCart.map((item) =>
          item.product.id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
              }
            : item
        );
      }

      return [
        ...currentCart,
        {
          product,
          quantity: minimumQuantity,
        },
      ];
    });
  };

  // ================= UPDATE QUANTITY =================
  const handleQuantityChange = (productId, change) => {
    setCart((currentCart) =>
      currentCart.map((item) => {
        if (item.product.id !== productId) {
          return item;
        }

        const minimumQuantity = Number(
          item.product.minimumOrderQuantity || 1
        );

        return {
          ...item,
          quantity: Math.max(
            minimumQuantity,
            item.quantity + change
          ),
        };
      })
    );
  };

  // ================= REMOVE FROM CART =================
  const handleRemoveFromCart = (productId) => {
    setCart((currentCart) =>
      currentCart.filter(
        (item) => item.product.id !== productId
      )
    );
  };

  // ================= ORDER PLACED =================
  const handleOrderPlaced = (order) => {
    console.log("Order saved successfully:", order);

    setCart([]);
    setMobileCartOpen(false);

    // Open My Orders after successful order placement
    navigate("/my-orders");
  };

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Header
        cartCount={cartCount}
        onLogin={() => setLoginOpen(true)}
        onLogout={handleLogout}
        onCartClick={() => setMobileCartOpen(true)}
        isLoggedIn={isLoggedIn}
      />

      {/* VENDOR NAVIGATION */}
      {isLoggedIn && (
        <div className="border-b border-[#34343A] bg-[#1C1C20]">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3 sm:px-8">
            <button
              type="button"
              onClick={() => navigate("/")}
              className={`text-sm font-bold transition ${
                !isOrdersPage
                  ? "text-[#C8102E]"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Product Catalogue
            </button>

            <button
              type="button"
              onClick={() => navigate("/my-orders")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
                isOrdersPage
                  ? "bg-[#C8102E] text-white"
                  : "border border-[#39393F] text-gray-300 hover:border-[#C8102E] hover:text-white"
              }`}
            >
              My Orders
            </button>
          </div>
        </div>
      )}

      {/* PRODUCT TICKER */}
      {!isOrdersPage && (
        <ProductTicker products={products} />
      )}

      {/* MY ORDERS PAGE */}
      {isOrdersPage && isLoggedIn ? (
        <MyOrders onBack={() => navigate("/")} />
      ) : (
        <>
          <main className="catalogue-main mx-auto w-full max-w-[1600px] px-8 pt-5">
            <div className="catalogue-layout">
              {loadingProducts ? (
                <div className="w-full py-20 text-center text-gray-400">
                  Loading products...
                </div>
              ) : productError ? (
                <div className="w-full py-20 text-center">
                  <p className="text-red-400">{productError}</p>

                  <button
                    onClick={() => window.location.reload()}
                    className="mt-4 rounded-lg bg-[#C8102E] px-5 py-2 text-sm font-bold text-white"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <ProductGrid
                  products={products}
                  search={search}
                  setSearch={setSearch}
                  category={category}
                  setCategory={setCategory}
                  sort={sort}
                  setSort={setSort}
                  isLoggedIn={isLoggedIn}
                  onLogin={() => setLoginOpen(true)}
                  onAddToCart={handleAddToCart}
                />
              )}

              <CartPanel
                cart={cart}
                customerProfile={customerProfile}
                onQuantityChange={handleQuantityChange}
                onRemove={handleRemoveFromCart}
                onOrderPlaced={handleOrderPlaced}
                isMobileOpen={mobileCartOpen}
                onClose={() => setMobileCartOpen(false)}
              />
            </div>
          </main>

          {/* MOBILE CART BUTTON */}
          {cartCount > 0 && (
            <button
              onClick={() => setMobileCartOpen(true)}
              className="fixed bottom-4 left-4 right-4 z-40 flex items-center justify-between rounded-lg bg-[#C8102E] px-5 py-3 text-sm font-bold text-white shadow-xl lg:hidden"
            >
              <span>View order ({cartCount})</span>
              <span>£{cartTotal.toFixed(2)}</span>
            </button>
          )}
        </>
      )}

      {/* VENDOR LOGIN */}
      <LoginModal
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLogin={handleLogin}
      />
    </div>
  );
}

export default App;
