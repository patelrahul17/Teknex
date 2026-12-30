
import pool from "../../config/db.js";

// GET ADMIN SETTINGS
export const getSettings = async (req, res) => {
  try {
    const [settings] = await pool.execute(
      `SELECT
          setting_key,
          JSON_UNQUOTE(setting_value) AS setting_value,
          updated_at
       FROM admin_settings
       ORDER BY setting_key ASC`
    );

    return res.status(200).json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error("Get settings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch settings.",
    });
  }
};

// UPDATE ADMIN SETTING
export const updateSetting = async (req, res) => {
  try {
    const settingKey = req.params.settingKey?.trim();
    const { setting_value } = req.body;

    if (
      !settingKey ||
      setting_value === undefined ||
      setting_value === null
    ) {
      return res.status(400).json({
        success: false,
        message: "Setting key and value are required.",
      });
    }

    // Check whether the setting exists
    const [existing] = await pool.execute(
      `SELECT setting_key
       FROM admin_settings
       WHERE setting_key = ?
       LIMIT 1`,
      [settingKey]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Setting not found.",
      });
    }

    // Store the value as valid JSON
    const jsonValue = JSON.stringify(String(setting_value));

    await pool.execute(
      `UPDATE admin_settings
       SET setting_value = ?
       WHERE setting_key = ?`,
      [jsonValue, settingKey]
    );

    return res.status(200).json({
      success: true,
      message: "Setting updated successfully.",
    });
  } catch (error) {
    console.error("Update setting error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update setting.",
    });
  }
};
