import dotenv from "dotenv";
dotenv.config();

import app from "./src/app.js";
import pool from "./src/config/db.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await pool.query("SELECT 1");

    console.log("MySQL connected successfully");

    app.get("/api/db-check", async (req, res) => {
      try {
        const [rows] = await pool.query(
          "SELECT DATABASE() AS databaseName"
        );

        res.status(200).json({
          success: true,
          message: "Database connection successful",
          database: rows[0].databaseName,
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: "Database query failed",
        });
      }
    });

    app.listen(PORT, () => {
      console.log(`TEKNEX server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("MySQL connection failed:", error.message);
    process.exit(1);
  }
};

startServer();
