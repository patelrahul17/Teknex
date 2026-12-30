
import bcrypt from "bcryptjs";
import pool from "../../config/db.js";

// CREATE VENDOR DIRECTLY AS APPROVED
export const createVendor = async (req, res) => {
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
        message: "All vendor fields are required.",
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
        message: "A vendor with this email already exists.",
      });
    }

    // Use the same password hashing method as vendor registration.
    const passwordHash = await bcrypt.hash(password, 12);

    const [result] = await pool.execute(
      `INSERT INTO vendors
       (
         name,
         email,
         password_hash,
         phone,
         address,
         status,
         submitted_at,
         approved_at
       )
       VALUES (?, ?, ?, ?, ?, 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [
        name.trim(),
        normalizedEmail,
        passwordHash,
        phone.trim(),
        address.trim(),
      ]
    );

    const [vendors] = await pool.execute(
      `SELECT
        id, name, email, phone, address, status,
        submitted_at, approved_at, created_at, updated_at
       FROM vendors
       WHERE id = ?
       LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: "Vendor created and approved successfully.",
      vendor: vendors[0],
    });
  } catch (error) {
    console.error("Create vendor error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create vendor.",
    });
  }
};

// GET ALL VENDORS
export const getAllVendors = async (req, res) => {
  try {
    const { status, search } = req.query;

    let sql = `
      SELECT
        id, name, email, phone, address, status,
        submitted_at, approved_at, created_at, updated_at
      FROM vendors
      WHERE 1 = 1
    `;

    const values = [];

    if (status) {
      const allowedStatuses = [
        "PENDING",
        "APPROVED",
        "REJECTED",
        "BLOCKED",
      ];

      if (!allowedStatuses.includes(status.toUpperCase())) {
        return res.status(400).json({
          success: false,
          message: "Invalid vendor status.",
        });
      }

      sql += " AND status = ?";
      values.push(status.toUpperCase());
    }

    if (search?.trim()) {
      sql += " AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)";
      const searchValue = `%${search.trim()}%`;
      values.push(searchValue, searchValue, searchValue);
    }

    sql += " ORDER BY created_at DESC";

    const [vendors] = await pool.execute(sql, values);

    return res.status(200).json({
      success: true,
      count: vendors.length,
      vendors,
    });
  } catch (error) {
    console.error("Get vendors error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch vendors.",
    });
  }
};

// GET VENDOR BY ID
export const getVendorById = async (req, res) => {
  try {
    const { vendorId } = req.params;

    const [vendors] = await pool.execute(
      `SELECT
        id, name, email, phone, address, status,
        submitted_at, approved_at, created_at, updated_at
       FROM vendors
       WHERE id = ?
       LIMIT 1`,
      [vendorId]
    );

    if (vendors.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      vendor: vendors[0],
    });
  } catch (error) {
    console.error("Get vendor error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch vendor.",
    });
  }
};

// UPDATE VENDOR DETAILS
export const updateVendor = async (req, res) => {
  try {
    const { vendorId } = req.params;

    const {
      name,
      email,
      phone,
      address,
      status,
      password,
    } = req.body;

    const allowedStatuses = [
      "PENDING",
      "APPROVED",
      "REJECTED",
      "BLOCKED",
    ];

    // Validate required fields
    if (
      !name?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !address?.trim() ||
      !status
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email, phone, address and status are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedStatus = status.toUpperCase();

    if (!allowedStatuses.includes(normalizedStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid vendor status.",
      });
    }

    // Validate optional password
    if (password && password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 6 characters.",
      });
    }

    // Check vendor exists
    const [existingVendor] = await pool.execute(
      `SELECT id
       FROM vendors
       WHERE id = ?
       LIMIT 1`,
      [vendorId]
    );

    if (existingVendor.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found.",
      });
    }

    // Check duplicate email excluding current vendor
    const [duplicateEmail] = await pool.execute(
      `SELECT id
       FROM vendors
       WHERE email = ? AND id != ?
       LIMIT 1`,
      [normalizedEmail, vendorId]
    );

    if (duplicateEmail.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Another vendor already uses this email.",
      });
    }

    let sql = `
      UPDATE vendors
      SET
        name = ?,
        email = ?,
        phone = ?,
        address = ?,
        status = ?,
        approved_at = CASE
          WHEN ? = 'APPROVED' AND approved_at IS NULL
            THEN CURRENT_TIMESTAMP
          ELSE approved_at
        END
    `;

    const values = [
      name.trim(),
      normalizedEmail,
      phone.trim(),
      address.trim(),
      normalizedStatus,
      normalizedStatus,
    ];

    // Only update password when Admin enters a new password
    if (password?.trim()) {
      const passwordHash = await bcrypt.hash(password, 12);

      sql += ", password_hash = ?";
      values.push(passwordHash);
    }

    sql += " WHERE id = ?";
    values.push(vendorId);

    await pool.execute(sql, values);

    const [updatedVendors] = await pool.execute(
      `SELECT
        id,
        name,
        email,
        phone,
        address,
        status,
        submitted_at,
        approved_at,
        created_at,
        updated_at
       FROM vendors
       WHERE id = ?
       LIMIT 1`,
      [vendorId]
    );

    return res.status(200).json({
      success: true,
      message: "Vendor details updated successfully.",
      vendor: updatedVendors[0],
    });
  } catch (error) {
    console.error("Update vendor error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update vendor details.",
    });
  }
};


// UPDATE VENDOR STATUS
const updateVendorStatus = async (req, res, newStatus) => {
  try {
    const { vendorId } = req.params;

    const [result] = await pool.execute(
      `UPDATE vendors
       SET status = ?,
           approved_at = CASE
             WHEN ? = 'APPROVED' THEN CURRENT_TIMESTAMP
             ELSE approved_at
           END
       WHERE id = ?`,
      [newStatus, newStatus, vendorId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Vendor ${newStatus.toLowerCase()} successfully.`,
      vendorId: Number(vendorId),
      status: newStatus,
    });
  } catch (error) {
    console.error(`Update vendor status error (${newStatus}):`, error);

    return res.status(500).json({
      success: false,
      message: "Unable to update vendor status.",
    });
  }
};

// APPROVE VENDOR
export const approveVendor = (req, res) =>
  updateVendorStatus(req, res, "APPROVED");

// REJECT VENDOR
export const rejectVendor = (req, res) =>
  updateVendorStatus(req, res, "REJECTED");

// BLOCK VENDOR
export const blockVendor = (req, res) =>
  updateVendorStatus(req, res, "BLOCKED");
