import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import path from "path";
import { fileURLToPath } from "url";

// Vendor routes
import vendorAuthRoutes from "./vendor/routes/vendorAuthRoutes.js";
import vendorOrderRoutes from "./vendor/routes/vendorOrderRoutes.js";
import catalogueRoutes from "./vendor/routes/catalogueRoutes.js";
import vendorProfileRoutes from "./vendor/routes/vendorProfileRoutes.js";

// Admin routes
import adminAuthRoutes from "./admin/routes/adminAuthRoutes.js";
import vendorManagementRoutes from "./admin/routes/vendorManagementRoutes.js";
import categoryRoutes from "./admin/routes/categoryRoutes.js";
import productRoutes from "./admin/routes/productRoutes.js";
import inventoryRoutes from "./admin/routes/inventoryRoutes.js";
import orderRoutes from "./admin/routes/orderRoutes.js";
import orderHistoryRoutes from "./admin/routes/orderHistoryRoutes.js";
import dashboardRoutes from "./admin/routes/dashboardRoutes.js";
import stockMovementRoutes from "./admin/routes/stockMovementRoutes.js";
import settingsRoutes from "./admin/routes/settingsRoutes.js";

// Session
import sessionRoutes from "./common/routes/sessionRoutes.js";

// Middleware
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "TEKNEX API is running",
  });
});

// ================= VENDOR =================
app.use("/api/vendor", vendorAuthRoutes);
app.use("/api/vendor/orders", vendorOrderRoutes);
app.use("/api/vendor/catalogue", catalogueRoutes);
app.use("/api/vendor/profile", vendorProfileRoutes);

// ================= ADMIN =================
app.use("/api/admin/auth", adminAuthRoutes);
app.use("/api/admin/vendors", vendorManagementRoutes);
app.use("/api/admin/categories", categoryRoutes);
app.use("/api/admin/products", productRoutes);
app.use("/api/admin/inventory", inventoryRoutes);
app.use("/api/admin/orders", orderRoutes);
app.use("/api/admin/order-history", orderHistoryRoutes);
app.use("/api/admin/dashboard", dashboardRoutes);
app.use("/api/admin/stock-movements", stockMovementRoutes);
app.use("/api/admin/settings", settingsRoutes);

// ================= SESSION =================
app.use("/api/session", sessionRoutes);

// Middleware
app.use(errorHandler);

export default app;
