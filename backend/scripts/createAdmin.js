import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import pool from "../config/db.js";

dotenv.config();

const createAdmin = async () => {
  try {
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error(
        "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required in .env"
      );
    }

    if (password.length < 8) {
      throw new Error("Admin password must contain at least 8 characters.");
    }

    const [existing] = await pool.execute(
      "SELECT id FROM admins WHERE email = ? LIMIT 1",
      [email]
    );

    if (existing.length > 0) {
      console.log("Admin account already exists.");
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await pool.execute(
      `INSERT INTO admins (name, email, password_hash, status)
       VALUES (?, ?, ?, 'ACTIVE')`,
      [name.trim(), email, passwordHash]
    );

    console.log("Initial Admin account created successfully.");
  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

createAdmin();
