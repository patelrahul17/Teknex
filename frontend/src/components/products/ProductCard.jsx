import { useEffect, useState } from "react";
import { LockKeyhole, Plus, ImageOff, X } from "lucide-react";

function ProductCard({ product, isLoggedIn, onLogin, onAddToCart }) {
  const [imageError, setImageError] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);

  useEffect(() => {
    setImageError(false);
    setShowImagePreview(false);
  }, [product.image]);

  // Close image preview using Escape key
  useEffect(() => {
    if (!showImagePreview) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowImagePreview(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    // Prevent background scrolling while preview is open
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [showImagePreview]);

  const minimumOrderQuantity = Math.max(
    1,
    Number(product.minimumOrderQuantity || 1),
  );

  const price = Number(product.price || 0);

  const hasBulkPrice =
    product.bulkPrice !== null &&
    product.bulkPrice !== undefined &&
    product.bulkPrice !== "";

  const bulkPrice = hasBulkPrice ? Number(product.bulkPrice) : null;

  return (
    <>
      <article className="product-card overflow-hidden rounded-[13px] border border-[#34343A] bg-[#1C1C20]">
        {/* PRODUCT IMAGE */}
        <div className="relative flex h-[180px] items-center justify-center overflow-hidden bg-white">
          {product.image && !imageError ? (
            <button
              type="button"
              onClick={() => setShowImagePreview(true)}
              className="flex h-full w-full cursor-zoom-in items-center justify-center"
              aria-label={`View larger image of ${product.name || "product"}`}
            >
              <img
                src={product.image}
                alt={product.name || "Product"}
                loading="lazy"
                className="h-full w-full object-contain p-1"
                onError={() => setImageError(true)}
              />
            </button>
          ) : (
            <div className="flex flex-col items-center gap-2 text-gray-400">
              <ImageOff size={28} />
              <span className="text-xs">No image available</span>
            </div>
          )}

          <span className="absolute bottom-2 right-2 rounded bg-black/70 px-2 py-1 text-[9px] font-bold text-white pointer-events-none">
            {product.model || "N/A"}
          </span>
        </div>

        {/* PRODUCT DETAILS */}
        <div className="p-3">
          <p className="text-[11px] font-black text-[#C8102E]">
            {product.model || "N/A"}
          </p>

          <h3 className="mt-1 min-h-[34px] text-[14px] font-extrabold leading-[17px] text-white">
            {product.name || "Unnamed Product"}
          </h3>

          <p className="mt-1 min-h-[34px] text-[11px] leading-[15px] text-gray-400">
            {product.description || "No description available."}
          </p>

          {/* CATEGORY AND MOQ */}
          <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-gray-400">
            <span className="truncate">
              {product.category || "Uncategorized"}
            </span>

            <span className="shrink-0">MOQ: {minimumOrderQuantity} pcs</span>
          </div>

          {/* PRICING AND ACTION */}
          <div className="mt-3 border-t border-[#39393F] pt-2">
            {isLoggedIn ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  {/* STANDARD PRICE */}
                  <div>
                    <p className="text-[10px] text-gray-400">Unit price</p>

                    <p className="text-[17px] font-black text-[#C8102E]">
                      £{price.toFixed(2)}
                    </p>
                  </div>

                  {/* BULK PRICE */}
                  {hasBulkPrice && (
                    <div className="text-right">
                      <p className="text-[10px] text-gray-400">
                        100 pcs, per unit
                      </p>

                      <p className="text-[13px] font-bold text-green-400">
                        £{bulkPrice.toFixed(2)}
                      </p>
                    </div>
                  )}
                </div>

                {/* ADD TO ORDER */}
                <button
                  type="button"
                  onClick={() => onAddToCart?.(product)}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-[#C8102E] px-3 py-2 text-[12px] font-bold text-white transition hover:bg-red-700"
                >
                  <Plus size={14} />
                  Add to order
                </button>
              </>
            ) : (
              /* LOGIN REQUIRED */
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-gray-300">
                    Trade price
                  </p>

                  <p className="mt-1 flex items-center gap-1 text-[10px] text-gray-500">
                    <LockKeyhole size={12} />
                    Login to view price
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onLogin}
                  className="rounded-md border border-[#C8102E] px-3 py-2 text-[11px] font-bold text-white transition hover:bg-[#C8102E]"
                >
                  Login
                </button>
              </div>
            )}
          </div>
        </div>
      </article>

      {/* FULL-SIZE IMAGE PREVIEW */}
      {showImagePreview && product.image && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-4 sm:p-8"
          onClick={() => setShowImagePreview(false)}
          role="presentation"
        >
          {/* CLOSE BUTTON */}
          <button
            type="button"
            onClick={() => setShowImagePreview(false)}
            className="absolute right-5 top-5 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#252529] text-white shadow-lg transition hover:bg-[#C8102E]"
            aria-label="Close image preview"
          >
            <X size={25} />
          </button>

          {/* LARGE IMAGE */}
          <div
            className="flex h-[65vh] w-[65vw] max-w-[750px] items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={product.image}
              alt={product.name || "Product preview"}
              className="h-full w-full rounded-lg object-contain shadow-2xl"
            />
          </div>
          {/* PRODUCT NAME */}
          <div className="absolute bottom-5 left-0 right-0 text-center">
            <p className="text-sm font-bold text-white">
              {product.name || "Product"}
            </p>
            <p className="mt-1 text-xs text-gray-400">{product.model || ""}</p>
          </div>
        </div>
      )}
    </>
  );
}

export default ProductCard;
