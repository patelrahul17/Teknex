import { useState } from "react";
import {
  X,
  UserPlus,
  LogIn,
  Clock3,
  Eye,
  EyeOff,
} from "lucide-react";

import {
  vendorLogin,
  vendorRegister,
} from "../../services/authService";

const initialRegistration = {
  name: "",
  email: "",
  password: "",
  phone: "",
  address: "",
};

function LoginModal({ isOpen, onClose, onLogin }) {
  const [activeTab, setActiveTab] = useState("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  const [registration, setRegistration] = useState(initialRegistration);

  const [error, setError] = useState("");
  const [pendingMessage, setPendingMessage] = useState(false);
  const [loading, setLoading] = useState(false);

  const inputClass =
    "w-full rounded-xl border border-[#39393F] bg-[#242428] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-[#C8102E]";

  // ================= CLOSE MODAL =================
  const closeModal = () => {
    if (loading) return;

    setError("");
    setPendingMessage(false);
    setActiveTab("login");
    setEmail("");
    setPassword("");
    setRegistration(initialRegistration);

    onClose?.();
  };

  // ================= SWITCH TAB =================
  const switchTab = (tab) => {
    setActiveTab(tab);
    setError("");
    setPendingMessage(false);
  };

  // ================= VENDOR LOGIN =================
  const handleLogin = async (event) => {
    event.preventDefault();

    if (loading) return;

    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await vendorLogin({
        email: normalizedEmail,
        password,
      });

      if (response.success && response.user) {
        onLogin?.(response.user);

        setEmail("");
        setPassword("");

        closeModal();
      } else {
        setError(response.message || "Unable to login.");
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ================= VENDOR REGISTRATION =================
  const handleRegistration = async (event) => {
    event.preventDefault();

    if (loading) return;

    setError("");

    const vendor = {
      name: registration.name.trim(),
      email: registration.email.trim().toLowerCase(),
      password: registration.password,
      phone: registration.phone.trim(),
      address: registration.address.trim(),
    };

    if (
      !vendor.name ||
      !vendor.email ||
      !vendor.password ||
      !vendor.phone ||
      !vendor.address
    ) {
      setError("Please complete all registration fields.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(vendor.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (vendor.password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await vendorRegister(vendor);

      if (response.success) {
        setRegistration(initialRegistration);
        setPendingMessage(true);
      } else {
        setError(
          response.message || "Unable to submit registration."
        );
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to submit registration. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ================= REGISTRATION INPUT UPDATE =================
  const updateRegistration = (event) => {
    const { name, value } = event.target;

    setRegistration((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          closeModal();
        }
      }}
    >
      <div className="relative my-auto w-full max-w-md rounded-2xl border border-[#39393F] bg-[#1C1C20] p-6 shadow-2xl">
        {/* CLOSE BUTTON */}
        <button
          onClick={closeModal}
          disabled={loading}
          className="absolute right-4 top-4 rounded-lg p-2 text-gray-400 hover:bg-[#333] hover:text-white disabled:opacity-50"
          aria-label="Close modal"
        >
          <X size={20} />
        </button>

        {/* HEADER */}
        <div className="mb-5 text-center">
          <h2 className="text-2xl font-black tracking-wide text-white">
            TEKNEX
          </h2>

          <p className="mt-1 text-xs text-gray-400">
            Wholesale vendor account
          </p>
        </div>

        {/* REGISTRATION SUCCESS */}
        {pendingMessage ? (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-500/10">
              <Clock3 size={32} className="text-yellow-400" />
            </div>

            <h2 className="mt-4 text-xl font-black text-white">
              Registration submitted
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-gray-400">
              Your vendor registration has been submitted successfully.
              Your account is waiting for admin approval.
            </p>

            <div className="mt-4 rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-3">
              <p className="text-xs font-bold text-yellow-400">
                Status: Pending approval
              </p>
            </div>

            <button
              onClick={() => switchTab("login")}
              className="mt-5 w-full rounded-xl bg-[#C8102E] px-4 py-3 text-sm font-bold text-white hover:bg-red-700"
            >
              Go to Login
            </button>
          </div>
        ) : (
          <>
            {/* LOGIN / REGISTER TABS */}
            <div className="mb-5 grid grid-cols-2 rounded-lg bg-[#111114] p-1">
              <button
                type="button"
                onClick={() => switchTab("login")}
                className={`flex items-center justify-center gap-2 rounded-md py-3 text-sm font-bold transition ${
                  activeTab === "login"
                    ? "bg-[#C8102E] text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <LogIn size={16} />
                Login
              </button>

              <button
                type="button"
                onClick={() => switchTab("register")}
                className={`flex items-center justify-center gap-2 rounded-md py-3 text-sm font-bold transition ${
                  activeTab === "register"
                    ? "bg-[#C8102E] text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <UserPlus size={16} />
                Register
              </button>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs leading-relaxed text-red-400">
                {error}
              </p>
            )}

            {/* ================= LOGIN FORM ================= */}
            {activeTab === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h3 className="text-xl font-black text-white">
                    Trade customer login
                  </h3>

                  <p className="mt-1 text-sm text-gray-400">
                    Login to view wholesale prices and place orders.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold text-gray-300">
                    Email address
                  </label>

                  <input
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                    }}
                    placeholder="Enter your email"
                    className={inputClass}
                    required
                    disabled={loading}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold text-gray-300">
                    Password
                  </label>

                  <div className="relative">
                    <input
                      type={showLoginPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setError("");
                      }}
                      placeholder="Enter your password"
                      className={`${inputClass} pr-12`}
                      required
                      disabled={loading}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowLoginPassword((prev) => !prev)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                      aria-label={
                        showLoginPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >
                      {showLoginPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#C8102E] px-4 py-3 font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Logging in..." : "Login"}
                </button>

                <p className="text-center text-xs text-gray-500">
                  New trade customer?{" "}
                  <button
                    type="button"
                    onClick={() => switchTab("register")}
                    className="font-bold text-[#E11D48] hover:underline"
                    disabled={loading}
                  >
                    Register here
                  </button>
                </p>
              </form>
            ) : (
              /* ================= REGISTRATION FORM ================= */
              <form
                onSubmit={handleRegistration}
                className="max-h-[65vh] space-y-3 overflow-y-auto pr-1"
              >
                <div>
                  <h3 className="text-xl font-black text-white">
                    Vendor registration
                  </h3>

                  <p className="mt-1 text-sm text-gray-400">
                    Create your TEKNEX trade account.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-300">
                    Full name
                  </label>

                  <input
                    name="name"
                    value={registration.name}
                    onChange={updateRegistration}
                    placeholder="Enter your full name"
                    className={inputClass}
                    required
                    disabled={loading}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-300">
                    Email address
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={registration.email}
                    onChange={updateRegistration}
                    placeholder="Enter your email"
                    className={inputClass}
                    required
                    disabled={loading}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-300">
                    Password
                  </label>

                  <div className="relative">
                    <input
                      type={showRegisterPassword ? "text" : "password"}
                      name="password"
                      value={registration.password}
                      onChange={updateRegistration}
                      placeholder="Create a password (minimum 6 characters)"
                      minLength={6}
                      className={`${inputClass} pr-12`}
                      required
                      disabled={loading}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowRegisterPassword((prev) => !prev)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                      aria-label={
                        showRegisterPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >
                      {showRegisterPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-300">
                    Phone number
                  </label>

                  <input
                    type="tel"
                    name="phone"
                    value={registration.phone}
                    onChange={updateRegistration}
                    placeholder="Enter phone number"
                    className={inputClass}
                    required
                    disabled={loading}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-300">
                    Address
                  </label>

                  <textarea
                    name="address"
                    value={registration.address}
                    onChange={updateRegistration}
                    placeholder="Enter your full address"
                    rows={2}
                    className={`${inputClass} resize-none`}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-3">
                  <p className="text-xs leading-relaxed text-yellow-300">
                    Your account will remain pending until the TEKNEX admin
                    approves your registration.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C8102E] px-4 py-3 font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <UserPlus size={16} />
                  {loading ? "Submitting..." : "Submit registration"}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default LoginModal;