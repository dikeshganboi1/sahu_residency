import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { formatBillingMonth, formatIstDate } from "@/lib/date-ist";

export interface RentReceiptPdfInput {
  propertyName: string;
  addressFull: string;
  phone: string | null;
  email: string | null;
  receiptNumber: string;
  paidAt: Date;
  tenantName: string;
  tenantPhone: string;
  roomNumber: string;
  roomTitle: string;
  amountPaise: number;
  method: string;
  reference: string | null;
  notes: string | null;
  isVoided: boolean;
  allocations: {
    billingMonth: string;
    allocatedPaise: number;
  }[];
}

function formatPdfRs(paise: number): string {
  const safe = Math.trunc(paise);
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  const formatted =
    rem === 0
      ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(
          whole
        )
      : new Intl.NumberFormat("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(whole + rem / 100);
  return `${safe < 0 ? "-" : ""}Rs. ${formatted}`;
}

export async function generateRentReceiptPdf(
  input: RentReceiptPdfInput
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const slate = rgb(15 / 255, 23 / 255, 42 / 255);
  const muted = rgb(71 / 255, 85 / 255, 105 / 255);
  const border = rgb(226 / 255, 232 / 255, 240 / 255);
  const accent = rgb(37 / 255, 99 / 255, 235 / 255);
  const red = rgb(220 / 255, 38 / 255, 38 / 255);

  let y = height - 56;

  // Header
  page.drawText(input.propertyName, {
    x: 48,
    y,
    size: 20,
    font: fontBold,
    color: slate,
  });

  page.drawText("RENT PAYMENT RECEIPT", {
    x: width - 210,
    y: y + 2,
    size: 12,
    font: fontBold,
    color: accent,
  });

  y -= 18;
  page.drawText(input.addressFull, {
    x: 48,
    y,
    size: 9,
    font: fontRegular,
    color: muted,
    maxWidth: 340,
  });

  if (input.phone || input.email) {
    y -= 24;
    const contactParts = [
      input.phone ? `Phone: ${input.phone}` : null,
      input.email ? `Email: ${input.email}` : null,
    ].filter(Boolean);
    page.drawText(contactParts.join("  |  "), {
      x: 48,
      y,
      size: 9,
      font: fontRegular,
      color: muted,
    });
  }

  y -= 18;
  page.drawLine({
    start: { x: 48, y },
    end: { x: width - 48, y },
    thickness: 1,
    color: border,
  });

  // Receipt Meta & Tenant Info
  y -= 28;
  page.drawText(`Receipt No: ${input.receiptNumber}`, {
    x: 48,
    y,
    size: 11,
    font: fontBold,
    color: slate,
  });
  page.drawText(`Payment Date: ${formatIstDate(input.paidAt)}`, {
    x: width - 210,
    y,
    size: 10,
    font: fontRegular,
    color: slate,
  });

  y -= 24;
  page.drawText(`Tenant Name: ${input.tenantName}`, {
    x: 48,
    y,
    size: 10,
    font: fontRegular,
    color: slate,
  });
  page.drawText(`Room: ${input.roomNumber} (${input.roomTitle})`, {
    x: width - 210,
    y,
    size: 10,
    font: fontRegular,
    color: slate,
  });

  y -= 18;
  page.drawText(`Phone: ${input.tenantPhone}`, {
    x: 48,
    y,
    size: 10,
    font: fontRegular,
    color: muted,
  });
  page.drawText(`Method: ${input.method.toUpperCase()}`, {
    x: width - 210,
    y,
    size: 10,
    font: fontRegular,
    color: slate,
  });

  if (input.reference) {
    y -= 18;
    page.drawText(`Reference: ${input.reference}`, {
      x: 48,
      y,
      size: 10,
      font: fontRegular,
      color: muted,
    });
  }

  // Table Header
  y -= 32;
  page.drawRectangle({
    x: 48,
    y: y - 6,
    width: width - 96,
    height: 24,
    color: rgb(248 / 255, 250 / 255, 252 / 255),
    borderColor: border,
    borderWidth: 1,
  });

  page.drawText("Particulars / Billing Month", {
    x: 58,
    y: y + 2,
    size: 10,
    font: fontBold,
    color: slate,
  });
  page.drawText("Amount", {
    x: width - 130,
    y: y + 2,
    size: 10,
    font: fontBold,
    color: slate,
  });

  y -= 28;
  let allocatedTotal = 0;
  for (const alloc of input.allocations) {
    allocatedTotal += alloc.allocatedPaise;
    page.drawText(
      `Rent & Charges — ${formatBillingMonth(alloc.billingMonth)}`,
      {
        x: 58,
        y,
        size: 10,
        font: fontRegular,
        color: slate,
      }
    );
    page.drawText(formatPdfRs(alloc.allocatedPaise), {
      x: width - 130,
      y,
      size: 10,
      font: fontRegular,
      color: slate,
    });
    y -= 20;
  }

  const unallocated = Math.max(0, input.amountPaise - allocatedTotal);
  if (unallocated > 0) {
    page.drawText("Advance / Unallocated Credit", {
      x: 58,
      y,
      size: 10,
      font: fontRegular,
      color: slate,
    });
    page.drawText(formatPdfRs(unallocated), {
      x: width - 130,
      y,
      size: 10,
      font: fontRegular,
      color: slate,
    });
    y -= 20;
  }

  y -= 6;
  page.drawLine({
    start: { x: 48, y },
    end: { x: width - 48, y },
    thickness: 1,
    color: border,
  });

  y -= 22;
  page.drawText("Total Amount Received", {
    x: 58,
    y,
    size: 11,
    font: fontBold,
    color: slate,
  });
  page.drawText(formatPdfRs(input.amountPaise), {
    x: width - 130,
    y,
    size: 11,
    font: fontBold,
    color: slate,
  });

  if (input.notes) {
    y -= 32;
    page.drawText(`Notes: ${input.notes}`, {
      x: 48,
      y,
      size: 9,
      font: fontRegular,
      color: muted,
      maxWidth: width - 96,
    });
  }

  if (input.isVoided) {
    page.drawText("VOIDED", {
      x: 170,
      y: height / 2 - 40,
      size: 72,
      font: fontBold,
      color: red,
      opacity: 0.25,
      rotate: degrees(30),
    });
  }

  page.drawText(
    "This is a computer-generated rent receipt issued by the property owner.",
    {
      x: 48,
      y: 48,
      size: 8.5,
      font: fontRegular,
      color: muted,
    }
  );

  return pdfDoc.save();
}
