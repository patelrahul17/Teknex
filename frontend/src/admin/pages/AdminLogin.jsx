import { useState } from "react";
import { LockKeyhole, Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminLogin } from "../../services/authService";

function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("admin@teknex.com");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Enter your admin email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await adminLogin({
        email: email.trim(),
        password,
      });

      // Supports both Axios response and response.data formats.
      const result = response?.data ?? response;

      if (result?.success && result?.accessToken) {
        navigate("/admin/dashboard", { replace: true });
      } else {
        setError(result?.message || "Login failed. Please try again.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <form className="admin-login-card" onSubmit={handleSubmit}>
        <div className="admin-login-icon">
          <LockKeyhole size={28} />
        </div>

        <h1>TEKNEX ADMIN</h1>
        <p>Sign in to manage your wholesale catalogue.</p>

        <label>Admin email</label>
        <input
          type="email"
          placeholder="Enter admin email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={loading}
        />

        <label>Password</label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
            className="w-full pr-10"
          />

          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={loading}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {error && <div className="admin-error">{error}</div>}

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login to Admin Panel"}
        </button>

        <span className="admin-login-note">
          Admin access only
        </span>
      </form>
    </div>
  );
}

export default AdminLogin;