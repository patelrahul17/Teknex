
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import api from "../../services/api";

const getProductImageUrl = (image) => {
  if (!image || typeof image !== "string") return "";

  const value = image.trim().replace(/\\/g, "/");

  if (
    /^(https?:)?\/\//i.test(value) ||
    value.startsWith("data:") ||
    value.startsWith("blob:")
  ) {
    return value;
  }

  const apiUrl =
    import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const serverBase = apiUrl
    .replace(/\/api\/?$/i, "")
    .replace(/\/$/, "");

  const imagePath = value.startsWith("/") ? value : `/${value}`;

  return `${serverBase}${imagePath}`;
};

function getUnitPrice(product, quantity) {
  if (
    quantity >= 100 &&
    product.bulkPrice !== null &&
    product.bulkPrice !== undefined
  ) {
    return Number(product.bulkPrice);
  }

  if (quantity > 10) {
    return Number(product.price) * 0.95;
  }

  return Number(product.price);
}

// ================= QUANTITY INPUT =================

function CartQuantityControl({
  productId,
  quantity,
  onQuantityChange,
}) {
  const [value, setValue] = useState(String(quantity));

  useEffect(() => {
    setValue(String(quantity));
  }, [quantity]);

  const updateQuantity = () => {
    const newQuantity = Number(value);

    if (!Number.isInteger(newQuantity) || newQuantity < 1) {
      setValue(String(quantity));
      return;
    }

    if (newQuantity !== quantity) {
      onQuantityChange(productId, newQuantity - quantity);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onQuantityChange(productId, -1)}
        disabled={quantity <= 1}
        className="flex h-7 w-7 items-center justify-center rounded-md border border-[#444] text-white transition hover:border-[#C8102E] disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Decrease quantity"
      >
        <Minus size={12} />
      </button>

      <input
        type="number"
        min="1"
        step="1"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={updateQuantity}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            updateQuantity();
            event.currentTarget.blur();
          }
        }}
        className="h-7 w-12 rounded-md border border-[#444] bg-[#17171B] text-center text-xs font-bold text-white outline-none focus:border-[#C8102E]"
        aria-label="Product quantity"
      />

      <button
        type="button"
        onClick={() => onQuantityChange(productId, 1)}
        className="flex h-7 w-7 items-center justify-center rounded-md border border-[#444] text-white transition hover:border-[#C8102E]"
        aria-label="Increase quantity"
      >
        <Plus size={12} />
      </button>
    </div>
  );
}

// ================= CART CONTENT =================

function CartContent({
  cart,
  customerProfile,
  onQuantityChange,
  onRemove,
  onClose,
  onOrderPlaced,
}) {
  const [customer, setCustomer] = useState({
    name: customerProfile?.name || "",
    email: customerProfile?.email || "",
    phone: customerProfile?.phone || "",
    address: customerProfile?.address || "",
  });

  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");

  useEffect(() => {
    setCustomer({
      name: customerProfile?.name || "",
      email: customerProfile?.email || "",
      phone: customerProfile?.phone || "",
      address: customerProfile?.address || "",
    });
  }, [customerProfile]);

  const total = cart.reduce(
    (sum, item) =>
      sum + getUnitPrice(item.product, item.quantity) * item.quantity,
    0
  );

  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const updateCustomer = (event) => {
    setCustomer((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const validateOrder = () => {
    if (!cart.length) {
      alert("Please add products to your order.");
      return false;
    }

    if (
      !customer.name.trim() ||
      !customer.email.trim() ||
      !customer.phone.trim() ||
      !customer.address.trim()
    ) {
      alert("Please enter your name, email, phone number and address.");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(customer.email.trim())) {
      alert("Please enter a valid email address.");
      return false;
    }

    return true;
  };

  // PLACE ORDER THROUGH BACKEND API
  const placeOrder = async () => {
    if (!validateOrder() || isPlacingOrder) return;

    setIsPlacingOrder(true);
    setOrderError("");

    try {
      const payload = {
        customer_name: customer.name.trim(),
        customer_email: customer.email.trim(),
        customer_phone: customer.phone.trim(),
        customer_address: customer.address.trim(),
        items: cart.map(({ product, quantity }) => ({
          product_id: Number(product.id),
          quantity: Number(quantity),
        })),
      };

      const response = await api.post("/vendor/orders", payload);

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to place your order."
        );
      }

      const order = response.data.order;

      alert(
        `Order placed successfully!\nOrder Number: ${order.order_number}`
      );

      onOrderPlaced?.(order);
    } catch (error) {
      console.error("Unable to place order:", error);

      setOrderError(
        error.response?.data?.message ||
          error.message ||
          "Unable to place your order. Please try again."
      );
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // SEND ORDER THROUGH WHATSAPP
  const sendWhatsAppOrder = () => {
    if (!validateOrder()) return;

    const lines = cart.map(({ product, quantity }) => {
      const unitPrice = getUnitPrice(product, quantity);

      return `${product.model} - ${product.name} x ${quantity} = £${(
        unitPrice * quantity
      ).toFixed(2)}`;
    });

    const message = [
      "TEKNEX WHOLESALE ORDER",
      "",
      `Name: ${customer.name}`,
      `Email: ${customer.email}`,
      `Phone: ${customer.phone}`,
      `Address: ${customer.address}`,
      "",
      ...lines,
      "",
      `Total items: ${totalItems}`,
      `Total: £${total.toFixed(2)}`,
    ].join("\n");

    window.open(
      `https://wa.me/447424704083?text=${encodeURIComponent(message)}`,
      "_blank"
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#1C1C20]">

      {/* ORDER HEADING */}
      <div className="flex items-center justify-between border-b border-[#34343A] px-4 py-2.5">
        <div>
          <h2 className="text-lg font-black text-white">
            Your order
          </h2>
          <p className="text-[10px] text-gray-500">
            {totalItems} items in your cart
          </p>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-[#333] hover:text-white lg:hidden"
            aria-label="Close order"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* CART PRODUCTS */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {cart.length === 0 ? (
          <div className="flex min-h-36 flex-col items-center justify-center text-center">
            <ShoppingBag size={30} className="text-gray-500" />

            <p className="mt-3 text-sm text-gray-400">
              Your order is empty. Tap "Add to order" on any product.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {cart.map(({ product, quantity }) => {
              const unitPrice = getUnitPrice(product, quantity);

              const hasBulkPrice =
                quantity >= 100 &&
                product.bulkPrice !== null &&
                product.bulkPrice !== undefined;

              const hasQuantityDiscount =
                quantity > 10 && !hasBulkPrice;

              const imageUrl = getProductImageUrl(
                product.image || product.image_url || ""
              );

              return (
                <div
                  key={product.id}
                  className="rounded-xl border border-[#39393F] bg-[#242428] p-3"
                >
                  <div className="flex gap-3">

                    {/* PRODUCT IMAGE */}
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={product.name || "Product"}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                        className="h-[88px] w-[88px] shrink-0 rounded-lg bg-white object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-lg bg-white text-gray-500">
                        <ShoppingBag size={27} />
                      </div>
                    )}

                    {/* PRODUCT INFORMATION */}
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold text-[#C8102E]">
                        {product.model || "N/A"}
                      </p>

                      <p className="mt-1 text-base font-extrabold leading-5 text-white">
                        {product.name}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <p className="text-xs font-semibold text-gray-300">
                          £{unitPrice.toFixed(2)} each
                        </p>

                        {hasQuantityDiscount && (
                          <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-[9px] font-bold text-green-400">
                            5% OFF
                          </span>
                        )}

                        {hasBulkPrice && (
                          <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[9px] font-bold text-blue-400">
                            BULK PRICE
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => onRemove(product.id)}
                      className="self-start rounded p-1 text-gray-500 hover:bg-red-500/10 hover:text-red-400"
                      aria-label={`Remove ${product.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {/* QUANTITY AND LINE TOTAL */}
                  <div className="mt-2 flex items-center justify-between border-t border-[#39393F] pt-2">
                    <CartQuantityControl
                      productId={product.id}
                      quantity={quantity}
                      onQuantityChange={onQuantityChange}
                    />

                    <p className="text-sm font-black text-white">
                      £{(unitPrice * quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* COMPACT CUSTOMER AND ORDER FOOTER */}
      <div className="shrink-0 border-t border-[#34343A] bg-[#1C1C20] p-3">

        {/* TOTAL */}
        <div className="mb-2 flex items-center justify-between">
          <div>
            <p className="text-[10px] text-gray-500">
              Total quantity: {totalItems} pcs
            </p>
            <span className="text-sm font-bold text-white">
              Order total
            </span>
          </div>

          <span className="text-lg font-black text-[#C8102E]">
            £{total.toFixed(2)}
          </span>
        </div>

        {/* CUSTOMER DETAILS */}
        <div className="mb-2">
          <p className="mb-1 text-[9px] font-bold uppercase tracking-wide text-gray-500">
            Vendor / Customer details
          </p>

          <div className="grid grid-cols-2 gap-1.5">
            <input
              name="name"
              value={customer.name}
              onChange={updateCustomer}
              placeholder="Name"
              className="h-8 min-w-0 rounded-md border border-[#39393F] bg-[#242428] px-2 py-1 text-[10px] text-white outline-none placeholder:text-gray-500 focus:border-[#C8102E]"
            />

            <input
              name="phone"
              type="tel"
              value={customer.phone}
              onChange={updateCustomer}
              placeholder="Phone number"
              className="h-8 min-w-0 rounded-md border border-[#39393F] bg-[#242428] px-2 py-1 text-[10px] text-white outline-none placeholder:text-gray-500 focus:border-[#C8102E]"
            />

            <input
              name="email"
              type="email"
              value={customer.email}
              onChange={updateCustomer}
              placeholder="Email address"
              className="col-span-2 h-8 min-w-0 rounded-md border border-[#39393F] bg-[#242428] px-2 py-1 text-[10px] text-white outline-none placeholder:text-gray-500 focus:border-[#C8102E]"
            />

            <textarea
              name="address"
              value={customer.address}
              onChange={updateCustomer}
              placeholder="Delivery address"
              rows={1}
              className="col-span-2 h-8 min-w-0 resize-none rounded-md border border-[#39393F] bg-[#242428] px-2 py-1 text-[10px] text-white outline-none placeholder:text-gray-500 focus:border-[#C8102E]"
            />
          </div>
        </div>

        {/* ERROR */}
        {orderError && (
          <p className="mb-2 rounded-lg bg-red-500/10 px-3 py-1.5 text-[10px] text-red-400">
            {orderError}
          </p>
        )}

        {/* PLACE ORDER */}
        <button
          onClick={placeOrder}
          disabled={cart.length === 0 || isPlacingOrder}
          className="w-full rounded-md bg-[#C8102E] px-2 py-1.5 text-[11px] font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPlacingOrder ? "Placing Order..." : "Place Order"}
        </button>

        {/* PDF AND WHATSAPP */}
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          <button
            onClick={() => window.print()}
            disabled={cart.length === 0}
            className="rounded-md bg-[#101014] px-2 py-1.5 text-[9px] font-bold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
          >
            Download PDF
          </button>

          <button
            onClick={sendWhatsAppOrder}
            disabled={cart.length === 0}
            className="rounded-md bg-[#00AD63] px-2 py-1.5 text-[9px] font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            WhatsApp Order
          </button>
        </div>
      </div>
    </div>
  );
}

// ================= CART PANEL =================

function CartPanel(props) {
  return (
    <>
      <aside className="order-panel hidden overflow-hidden rounded-2xl border border-[#34343A] lg:block">
        <CartContent {...props} />
      </aside>

      {props.isMobileOpen && (
        <div className="fixed inset-0 z-[60] bg-black/70 lg:hidden">
          <div className="absolute bottom-0 left-0 right-0 h-[88vh] overflow-hidden rounded-t-2xl border-t border-[#444]">
            <CartContent {...props} />
          </div>
        </div>
      )}
    </>
  );
}

export default CartPanel;
