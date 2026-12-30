import pool from "../../config/db.js";

// GET VENDOR PROFILE
export const getVendorProfile = async (req, res) => {
  try {
    const [vendors] = await pool.execute(
      `SELECT id, name, email, phone, address, status, submitted_at, approved_at
       FROM vendors
       WHERE id = ?
       LIMIT 1`,
      [req.vendor.id]
    );

    if (!vendors.length) {
      return res.status(404).json({
        success: false,
        message: "Vendor profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      vendor: vendors[0],
    });
  } catch (error) {
    console.error("Get vendor profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch vendor profile.",
    });
  }
};

// UPDATE VENDOR PROFILE
export const updateVendorProfile = async (req, res) => {
  try {
    const { name, phone, address } = req.body;

    if (!name?.trim() || !phone?.trim() || !address?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name, phone and address are required.",
      });
    }

    const [result] = await pool.execute(
      `UPDATE vendors
       SET name = ?, phone = ?, address = ?
       WHERE id = ? AND status = 'APPROVED'`,
      [
        name.trim(),
        phone.trim(),
        address.trim(),
        req.vendor.id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Active vendor profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Vendor profile updated successfully.",
    });
  } catch (error) {
    console.error("Update vendor profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update vendor profile.",
    });
  }
};
