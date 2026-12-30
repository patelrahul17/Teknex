
import crypto from "crypto";
import jwt from "jsonwebtoken";
import pool from "../../config/db.js";

const COOKIE_NAME = "refreshToken";
const REFRESH_TOKEN_DAYS = 30;

const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString("hex");
};

const setRefreshCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
    path: "/",
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
};

// REFRESH ACCESS TOKEN
export const refreshSession = async (req, res) => {
  const oldToken = req.cookies?.[COOKIE_NAME];

  if (!oldToken) {
    return res.status(401).json({
      success: false,
      message: "Refresh token is required. Please login again.",
    });
  }

  let connection;
  let transactionStarted = false;

  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing.");
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const tokenHash = hashToken(oldToken);

    const [tokens] = await connection.query(
      `SELECT id, vendor_id, admin_id, expires_at
       FROM refresh_tokens
       WHERE token_hash = ?
         AND revoked_at IS NULL
         AND expires_at > NOW()
       LIMIT 1
       FOR UPDATE`,
      [tokenHash]
    );

    if (tokens.length === 0) {
      await connection.rollback();
      transactionStarted = false;
      clearRefreshCookie(res);

      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token. Please login again.",
      });
    }

    const savedToken = tokens[0];

    let role;
    let userId;
    let userEmail;

    if (savedToken.admin_id !== null && savedToken.vendor_id === null) {
      role = "ADMIN";
      userId = savedToken.admin_id;

      const [admins] = await connection.query(
        `SELECT id, name, email, status
         FROM admins
         WHERE id = ?
         LIMIT 1`,
        [userId]
      );

      if (admins.length === 0 || admins[0].status !== "ACTIVE") {
        await connection.rollback();
        transactionStarted = false;
        clearRefreshCookie(res);

        return res.status(403).json({
          success: false,
          message: "Admin account is unavailable.",
        });
      }

      userEmail = admins[0].email;
    } else if (
      savedToken.vendor_id !== null &&
      savedToken.admin_id === null
    ) {
      role = "VENDOR";
      userId = savedToken.vendor_id;

      const [vendors] = await connection.query(
        `SELECT id, name, email, status
         FROM vendors
         WHERE id = ?
         LIMIT 1`,
        [userId]
      );

      if (vendors.length === 0 || vendors[0].status !== "APPROVED") {
        await connection.rollback();
        transactionStarted = false;
        clearRefreshCookie(res);

        return res.status(403).json({
          success: false,
          message: "Vendor account is unavailable or not approved.",
        });
      }

      userEmail = vendors[0].email;
    } else {
      await connection.rollback();
      transactionStarted = false;
      clearRefreshCookie(res);

      return res.status(401).json({
        success: false,
        message: "Invalid refresh token ownership.",
      });
    }

    const newRefreshToken = generateRefreshToken();
    const newTokenHash = hashToken(newRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_DAYS);

    const ownerColumn = role === "ADMIN" ? "admin_id" : "vendor_id";

    await connection.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW()
       WHERE id = ?`,
      [savedToken.id]
    );

    await connection.query(
      `INSERT INTO refresh_tokens (${ownerColumn}, token_hash, expires_at)
       VALUES (?, ?, ?)`,
      [userId, newTokenHash, expiresAt]
    );

    const accessToken = jwt.sign(
      {
        id: userId,
        email: userEmail,
        role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      }
    );

    await connection.commit();
    transactionStarted = false;

    setRefreshCookie(res, newRefreshToken);

    return res.status(200).json({
      success: true,
      message: "Session refreshed successfully.",
      accessToken,
      tokenType: "Bearer",
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      role,
    });
  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }

    console.error("Refresh session error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to refresh session.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// LOGOUT
export const logoutSession = async (req, res) => {
  try {
    const refreshToken = req.cookies?.[COOKIE_NAME];

    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);

      await pool.query(
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE token_hash = ?
           AND revoked_at IS NULL`,
        [tokenHash]
      );
    }

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    console.error("Logout error:", error);

    clearRefreshCookie(res);

    return res.status(500).json({
      success: false,
      message: "Unable to logout.",
    });
  }
};
