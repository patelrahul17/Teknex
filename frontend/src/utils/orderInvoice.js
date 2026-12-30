
import jsPDF from "jspdf";

const COLORS = {
  red: [190, 24, 48],
  dark: [24, 39, 62],
  navy: [31, 55, 86],
  gray: [82, 95, 112],
  light: [239, 244, 250],
  lightBlue: [229, 238, 249],
  border: [207, 217, 229],
  white: [255, 255, 255],
  green: [20, 116, 78],
  teal: [13, 112, 125],
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const acceptedStatuses = [
  "ACCEPTED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

export const downloadOrderInvoice = (order, items = []) => {
  const status = String(order?.status || "").toUpperCase();

  if (!acceptedStatuses.includes(status)) {
    throw new Error("The invoice is available only after order acceptance.");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("No order products are available for this invoice.");
  }

  const acceptedItems = items.filter(
    (item) =>
      item.accepted_quantity !== null && item.accepted_quantity !== undefined,
  );

  if (!acceptedItems.length) {
    throw new Error("Accepted quantities are not available.");
  }

  if (order.total_amount === null || order.total_amount === undefined) {
    throw new Error("The saved final order amount is unavailable.");
  }

  acceptedItems.forEach((item) => {
    const quantity = Number(item.accepted_quantity);

    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new Error("An accepted product quantity is invalid.");
    }

    if (item.line_total === null || item.line_total === undefined) {
      throw new Error("A saved product line total is missing.");
    }
  });

  const orderNumber = order.order_number || `ORD-${order.id}`;

  const pdf = new jsPDF({
    unit: "mm",
    format: "a4",
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  let y = 20;

  // ================= HELPERS =================

  const setTextColor = (color) => {
    pdf.setTextColor(...color);
  };

  const drawRoundedBox = (
    x,
    top,
    width,
    height,
    fillColor,
    borderColor = fillColor,
  ) => {
    pdf.setFillColor(...fillColor);
    pdf.setDrawColor(...borderColor);
    pdf.roundedRect(x, top, width, height, 2, 2, "FD");
  };

  const addFooter = () => {
    pdf.setDrawColor(...COLORS.border);
    pdf.setLineWidth(0.3);
    pdf.line(margin, pageHeight - 17, pageWidth - margin, pageHeight - 17);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    setTextColor(COLORS.gray);

    pdf.text("TEKNEX | Wholesale Order Invoice", margin, pageHeight - 10);

    pdf.text(`Order ${orderNumber}`, pageWidth - margin, pageHeight - 10, {
      align: "right",
    });
  };

  const addNewPage = () => {
    addFooter();
    pdf.addPage();
    y = 20;
  };

  const checkPageSpace = (requiredHeight) => {
    if (y + requiredHeight > pageHeight - 23) {
      addNewPage();
    }
  };

  const drawSectionHeading = (heading) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    setTextColor(COLORS.dark);
    pdf.text(heading.toUpperCase(), margin, y);

    y += 3;

    pdf.setDrawColor(...COLORS.border);
    pdf.line(margin, y, pageWidth - margin, y);

    y += 7;
  };

  // ================= HEADER =================

  pdf.setFillColor(...COLORS.red);
  pdf.rect(0, 0, pageWidth, 4, "F");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(27);
  setTextColor(COLORS.dark);
  pdf.text("TEKNEX", margin, y + 3);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  setTextColor(COLORS.gray);
  pdf.text("WHOLESALE DISTRIBUTION", margin, y + 9);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(23);
  setTextColor(COLORS.red);

  pdf.text("INVOICE", pageWidth - margin, y + 2, {
    align: "right",
  });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  setTextColor(COLORS.gray);

  pdf.text("OFFICIAL ORDER BILL", pageWidth - margin, y + 9, {
    align: "right",
  });

  y += 19;

  pdf.setDrawColor(...COLORS.red);
  pdf.setLineWidth(0.8);
  pdf.line(margin, y, pageWidth - margin, y);

  y += 10;

  // ================= INVOICE INFORMATION =================

  const infoBoxHeight = 27;
  const halfWidth = (contentWidth - 6) / 2;

  drawRoundedBox(
    margin,
    y,
    halfWidth,
    infoBoxHeight,
    COLORS.light,
    COLORS.border,
  );

  drawRoundedBox(
    margin + halfWidth + 6,
    y,
    halfWidth,
    infoBoxHeight,
    COLORS.light,
    COLORS.border,
  );

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  setTextColor(COLORS.gray);

  pdf.text("INVOICE NUMBER", margin + 5, y + 7);
  pdf.text("ORDER DATE", margin + halfWidth + 11, y + 7);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  setTextColor(COLORS.dark);

  pdf.text(String(orderNumber), margin + 5, y + 15);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);

  pdf.text(
    formatDate(order.created_at || order.createdAt),
    margin + halfWidth + 11,
    y + 15,
  );

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.5);
  setTextColor(COLORS.gray);

  pdf.text("STATUS", margin + 5, y + 22);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  setTextColor(COLORS.green);

  pdf.text(status.replaceAll("_", " "), margin + 25, y + 22);

  y += infoBoxHeight + 11;

  // ================= VENDOR / CUSTOMER DETAILS =================

  drawSectionHeading("Vendor & Delivery Information");

  const details = [
    ["Vendor Name", order.vendor_name || order.customer_name],
    ["Email Address", order.vendor_email || order.customer_email],
    ["Contact Number", order.customer_phone],
    ["Delivery Address", order.customer_address],
  ];

  const detailColumnGap = 8;
  const detailColumnWidth = (contentWidth - detailColumnGap) / 2;

  details.forEach(([label, value], index) => {
    const column = index % 2;
    const x = margin + column * (detailColumnWidth + detailColumnGap);

    const isNewRow = index % 2 === 0;

    if (isNewRow && index !== 0) {
      y += 16;
    }

    const currentY = y;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    setTextColor(COLORS.gray);
    pdf.text(label.toUpperCase(), x, currentY);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8.5);
    setTextColor(COLORS.dark);

    const lines = pdf.splitTextToSize(
      String(value || "—"),
      detailColumnWidth - 3,
    );

    pdf.text(lines.slice(0, 2), x, currentY + 6);
  });

  y += 23;

  // ================= PRODUCT TABLE =================

  checkPageSpace(30);

  drawSectionHeading("Accepted Product & Pricing Details");

  const columns = [
    { label: "PRODUCT", width: 34, align: "left" },
    { label: "MODEL NO.", width: 19, align: "left" },
    { label: "ORDER QTY", width: 14, align: "center" },
    { label: "ACCEPTED QTY", width: 14, align: "center" },
    { label: "ORIGINAL UNIT PRICE", width: 20, align: "right" },
    { label: "DISCOUNT", width: 25, align: "center" },
    { label: "FINAL UNIT PRICE", width: 20, align: "right" },
    { label: "PRODUCT TOTAL", width: 22, align: "right" },
  ];

  const originalWidth = columns.reduce(
    (total, column) => total + column.width,
    0,
  );

  columns.forEach((column) => {
    column.width = (column.width / originalWidth) * contentWidth;
  });

  const drawTableHeader = () => {
    const headerHeight = 13;

    pdf.setFillColor(...COLORS.navy);
    pdf.roundedRect(margin, y, contentWidth, headerHeight, 1.5, 1.5, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(5.8);
    setTextColor(COLORS.white);

    let x = margin;

    columns.forEach((column) => {
      const textX =
        column.align === "right"
          ? x + column.width - 1.5
          : column.align === "center"
            ? x + column.width / 2
            : x + 1.5;

      // Wrap long headings inside their own column to prevent collisions.
      const headerLines = pdf.splitTextToSize(
        column.label,
        Math.max(column.width - 3, 8),
      );
      const lineHeight = 2.5;
      const textY =
        y + (headerHeight - (headerLines.length - 1) * lineHeight) / 2 + 1.8;

      pdf.text(headerLines, textX, textY, {
        align: column.align,
        lineHeightFactor: 1,
      });

      x += column.width;
    });

    y += headerHeight;
  };

  drawTableHeader();

  acceptedItems.forEach((item, index) => {
    const productName = item.product_name || item.name || "Product";
    const modelNumber = item.model_number || item.modelNo || "—";
    const acceptedQuantity = Number(item.accepted_quantity || 0);
    const orderQuantity = Number(item.quantity || 0);

    const pricingType = String(item.pricing_type || "").toUpperCase();

    const originalUnitPrice = Number(
      item.original_unit_price ??
        item.price ??
        item.selling_price ??
        item.unit_price ??
        0,
    );

    const hasBulkPrice =
      item.bulk_price !== null && item.bulk_price !== undefined;

    const isBulkPrice =
      pricingType.includes("BULK") ||
      (!pricingType && acceptedQuantity >= 100 && hasBulkPrice);

    const finalUnitPrice = Number(
      item.unit_price ?? (isBulkPrice ? item.bulk_price : originalUnitPrice),
    );

    let discountApplied = "No discount";

    if (isBulkPrice) {
      discountApplied = "Bulk price applied";
    } else if (originalUnitPrice > 0 && finalUnitPrice < originalUnitPrice) {
      const discountPercentage =
        ((originalUnitPrice - finalUnitPrice) / originalUnitPrice) * 100;

      discountApplied = `${discountPercentage.toFixed(2)}%`;
    }

    const lineTotal = Number(item.line_total ?? 0);

    const values = [
      productName,
      modelNumber,
      String(orderQuantity),
      String(acceptedQuantity),
      formatCurrency(originalUnitPrice),
      discountApplied,
      formatCurrency(finalUnitPrice),
      formatCurrency(lineTotal),
    ];

    const wrapped = values.map((value, columnIndex) =>
      pdf.splitTextToSize(String(value), columns[columnIndex].width - 3),
    );

    const rowHeight = Math.max(
      12,
      ...wrapped.map((lines) => lines.length * 3.5 + 5),
    );

    if (y + rowHeight > pageHeight - 25) {
      addNewPage();
      drawTableHeader();
    }

    if (index % 2 === 0) {
      pdf.setFillColor(...COLORS.lightBlue);
      pdf.rect(margin, y, contentWidth, rowHeight, "F");
    }

    pdf.setDrawColor(...COLORS.border);
    pdf.setLineWidth(0.2);
    pdf.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);

    let x = margin;

    wrapped.forEach((lines, columnIndex) => {
      const column = columns[columnIndex];

      pdf.setFont("helvetica", columnIndex === 7 ? "bold" : "normal");

      pdf.setFontSize(columnIndex === 5 ? 5.8 : 6.8);

      setTextColor(
        columnIndex === 7
          ? COLORS.dark
          : columnIndex === 5 && discountApplied !== "No discount"
            ? COLORS.teal
            : COLORS.gray,
      );

      const textX =
        column.align === "right"
          ? x + column.width - 1.5
          : column.align === "center"
            ? x + column.width / 2
            : x + 1.5;

      pdf.text(lines, textX, y + 6, {
        align: column.align,
      });

      x += column.width;
    });

    y += rowHeight;
  });

  // ================= TOTAL SUMMARY =================

  y += 10;

  checkPageSpace(43);

  const totalBoxWidth = 83;
  const totalBoxX = pageWidth - margin - totalBoxWidth;

  drawRoundedBox(totalBoxX, y, totalBoxWidth, 27, COLORS.dark, COLORS.dark);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  setTextColor(COLORS.white);

  pdf.text("FINAL AMOUNT", totalBoxX + 5, y + 9);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  setTextColor(COLORS.white);

  pdf.text(formatCurrency(order.total_amount), totalBoxX + 5, y + 20);

  y += 36;

  // ================= NOTES =================

  checkPageSpace(20);

  pdf.setDrawColor(...COLORS.border);
  pdf.line(margin, y, pageWidth - margin, y);

  y += 7;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  setTextColor(COLORS.dark);

  pdf.text("IMPORTANT NOTE", margin, y);

  y += 5;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.5);
  setTextColor(COLORS.gray);

  const note =
    "This invoice reflects the product quantities accepted by TEKNEX. " +
    "The final amount is based on the accepted quantities and saved product line totals.";

  const noteLines = pdf.splitTextToSize(note, contentWidth);

  pdf.text(noteLines, margin, y);

  y += noteLines.length * 4 + 8;

  // ================= FOOTER & DOWNLOAD =================

  addFooter();

  const safeOrderNumber = String(orderNumber).replace(/[^a-zA-Z0-9-_]/g, "-");

  pdf.save(`TEKNEX-Invoice-${safeOrderNumber}.pdf`);
};
