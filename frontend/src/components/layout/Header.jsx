
import { ShoppingBag, Phone, UserRound, LogOut } from "lucide-react";
import { useState } from "react";

function Header({
  cartCount = 0,
  onLogin,
  onCartClick,
  isLoggedIn,
  onLogout,
}) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    try {
      setIsLoggingOut(true);
      await onLogout?.();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="site-header sticky top-0 z-40 border-b-[3px] border-[#C8102E] bg-[#090909]">
      <div className="header-inner mx-auto flex h-[65px] max-w-[1600px] items-center justify-between px-4">
        {/* LOGO AND TITLE */}
        <div className="flex h-full items-center gap-8">
          <div className="flex w-[88px] items-center justify-center">
            <img
              src="/teknex-logo.png"
              alt="TEKNEX"
              className="h-[52px] w-[88px] object-contain"
            />
          </div>

          <div className="hidden border-l border-[#444] pl-8 sm:block">
            <p className="text-[13px] font-semibold text-white">
              Wholesale order catalog
            </p>
          </div>
        </div>

        {/* HEADER ACTIONS */}
        <div className="flex items-center gap-3 sm:gap-4">
          {isLoggedIn ? (
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex items-center gap-1.5 rounded-md bg-[#C8102E] px-3 py-2 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 sm:text-sm"
            >
              <LogOut size={15} />
              {isLoggingOut ? "Logging out..." : "Logout"}
            </button>
          ) : (
            <button
              onClick={onLogin}
              className="flex items-center gap-1.5 rounded-md bg-[#C8102E] px-3 py-2 text-xs font-bold text-white transition hover:bg-red-700 sm:px-4 sm:text-sm"
            >
              <UserRound size={15} />
              Login / Register
            </button>
          )}

          {/* CONTACT */}
          <a
            href="tel:07424704083"
            className="hidden items-center gap-2 text-[13px] font-bold text-white sm:flex"
          >
            <Phone size={15} />
            Call 07424704083
          </a>

          {/* MOBILE CART */}
          <button
            onClick={onCartClick}
            className="relative rounded-md border border-[#444] p-2 text-white hover:border-[#C8102E] lg:hidden"
            aria-label={`View order, ${cartCount} items`}
          >
            <ShoppingBag size={19} />

            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C8102E] px-1 text-[10px] font-bold">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;
