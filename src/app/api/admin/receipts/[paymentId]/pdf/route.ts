import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { siteConfig } from "@/config/site";
import { getAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import {
  PaymentModel,
  RentInvoiceModel,
  RoomModel,
  SettingsModel,
  TenantModel,
} from "@/lib/db/models";
import { generateRentReceiptPdf } from "@/lib/pdf/rent-receipt";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ paymentId: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { paymentId } = await context.params;
  if (!Types.ObjectId.isValid(paymentId)) {
    return NextResponse.json({ error: "Invalid payment ID." }, { status: 400 });
  }

  await connectToDatabase();
  const payment = await PaymentModel.findById(paymentId).lean();
  if (!payment) {
    return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  }

  const invoiceIds = (payment.allocations ?? []).map((a) => a.invoiceId);

  const [tenant, room, settings, invoices] = await Promise.all([
    TenantModel.findById(payment.tenantId).select("fullName phone").lean(),
    RoomModel.findById(payment.roomId).select("roomNumber title").lean(),
    SettingsModel.findOne({ key: "default" })
      .select("propertyProfile contact")
      .lean(),
    RentInvoiceModel.find({ _id: { $in: invoiceIds } })
      .select("billingMonth")
      .lean(),
  ]);

  const invoiceMap = new Map(
    invoices.map((inv) => [String(inv._id), inv.billingMonth])
  );

  const pdfBytes = await generateRentReceiptPdf({
    propertyName: settings?.propertyProfile?.name || siteConfig.name,
    addressFull:
      settings?.propertyProfile?.addressFull || siteConfig.address.full,
    phone: settings?.contact?.phone ?? siteConfig.contact.phone,
    email: settings?.contact?.email ?? siteConfig.contact.email,
    receiptNumber: payment.receiptNumber,
    paidAt: payment.paidAt,
    tenantName: tenant?.fullName ?? "Tenant",
    tenantPhone: tenant?.phone ?? "",
    roomNumber: room?.roomNumber ?? "—",
    roomTitle: room?.title ?? "Room",
    amountPaise: payment.amountPaise,
    method: payment.method,
    reference: payment.reference ?? null,
    notes: payment.notes ?? null,
    isVoided: Boolean(payment.isVoided),
    allocations: (payment.allocations ?? []).map((a) => ({
      billingMonth: invoiceMap.get(String(a.invoiceId)) ?? "—",
      allocatedPaise: a.allocatedPaise,
    })),
  });

  const isDownload = request.nextUrl.searchParams.get("download") === "1";
  const safeFilename = `${payment.receiptNumber.replace(/[^a-zA-Z0-9_-]/g, "")}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${
        isDownload ? "attachment" : "inline"
      }; filename="${safeFilename}"`,
      "Cache-Control": "no-store",
    },
  });
}
