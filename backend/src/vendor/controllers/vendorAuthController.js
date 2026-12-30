
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../../config/db.js";
import { saveRefreshToken } from "../../utils/refreshToken.js";

// Generate JWT token
const generateToken = (vendor) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from .env");
  }

  return jwt.sign(
    {
      id: vendor.id,
      email: vendor.email,
      role: "VENDOR",
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    }
  );
};

// VENDOR REGISTRATION
export const registerVendor = async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !password ||
      !phone?.trim() ||
      !address?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 6 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [existingVendor] = await pool.execute(
      "SELECT id FROM vendors WHERE email = ? LIMIT 1",
      [normalizedEmail]
    );

    if (existingVendor.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [result] = await pool.execute(
      `INSERT INTO vendors
       (name, email, password_hash, phone, address, status)
       VALUES (?, ?, ?, ?, ?, 'PENDING')`,
      [
        name.trim(),
        normalizedEmail,
        passwordHash,
        phone.trim(),
        address.trim(),
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Registration submitted. Waiting for admin approval.",
      vendorId: result.insertId,
      status: "PENDING",
    });
  } catch (error) {
    console.error("Vendor registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to register vendor.",
    });
  }
};

// VENDOR LOGIN
export const loginVendor = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const [vendors] = await pool.execute(
      `SELECT
        id, name, email, password_hash,
        phone, address, status
       FROM vendors
       WHERE email = ?
       LIMIT 1`,
      [email.trim().toLowerCase()]
    );

    if (vendors.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const vendor = vendors[0];

    const passwordMatches = await bcrypt.compare(
      password,
      vendor.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (vendor.status !== "APPROVED") {
      const messages = {
        PENDING: "Your account is waiting for admin approval.",
        REJECTED: "Your registration has been rejected.",
        BLOCKED: "Your account has been blocked.",
      };

      return res.status(403).json({
        success: false,
        message: messages[vendor.status] || "Account is not active.",
        status: vendor.status,
      });
    }

    // Save refresh token in database and HTTP-only cookie
    await saveRefreshToken(vendor.id, "VENDOR", res);

    const accessToken = generateToken(vendor);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      accessToken,
      tokenType: "Bearer",
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      user: {
        id: vendor.id,
        name: vendor.name,
        email: vendor.email,
        phone: vendor.phone,
        address: vendor.address,
        role: "VENDOR",
        status: vendor.status,
      },
    });
  } catch (error) {
    console.error("Vendor login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to login vendor.",
    });
  }
};
