export const errorHandler = (error, req, res, next) => {
  console.error("API Error:", error);

  if (res.headersSent) {
    return next(error);
  }

  // ================= FILE UPLOAD ERRORS =================
  if (error.name === "MulterError") {
    let message = "File upload failed.";
    let statusCode = 400;

    if (error.code === "LIMIT_FILE_SIZE") {
      message = "Image size must not exceed 5 MB.";
      statusCode = 413;
    } else if (error.code === "LIMIT_UNEXPECTED_FILE") {
      message = "Unexpected file field. Use the field name 'image'.";
    }

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }

  // Invalid image format from fileFilter
  if (
    /only .*jpg|only .*jpeg|only .*png|only .*webp|invalid file type|unsupported file/i.test(
      error.message || ""
    )
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  const statusCode =
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode <= 599
      ? error.statusCode
      : 500;

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error."
        : error.message || "Request failed.",
  });
};
