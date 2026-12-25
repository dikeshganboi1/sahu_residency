export type InvoiceLineItemType =
  | "base_rent"
  | "electricity_fixed"
  | "electricity_meter"
  | "water"
  | "maintenance"
  | "adjustment";

export interface AdminInvoiceLineItem {
  label: string;
  type: InvoiceLineItemType;
  amountPaise: number;
}

export interface AdminRentInvoice {
  id: string;
  tenancyId: string;
  roomId: string;
  roomNumber: string;
  roomTitle: string;
  tenantId: string;
  tenantName: string;
  tenantPhone: string;
  billingMonth: string;
  dueDate: string;
  lineItems: AdminInvoiceLineItem[];
  totalPaise: number;
  paidPaise: number;
  balancePaise: number;
  status: "unpaid" | "partial" | "paid" | "void";
  createdAt: string;
}

export type PaymentMethod =
  | "cash"
  | "upi"
  | "bank_transfer"
  | "cheque"
  | "other";

export interface AdminPaymentAllocation {
  invoiceId: string;
  billingMonth: string;
  allocatedPaise: number;
}

export interface AdminPayment {
  id: string;
  tenancyId: string;
  tenantId: string;
  tenantName: string;
  tenantPhone: string;
  roomId: string;
  roomNumber: string;
  roomTitle: string;
  amountPaise: number;
  method: PaymentMethod;
  reference: string | null;
  paidAt: string;
  receiptNumber: string;
  allocations: AdminPaymentAllocation[];
  notes: string | null;
  isVoided: boolean;
  createdAt: string;
}

export interface BillingOverviewStats {
  currentMonth: string;
  expectedMonthlyRentPaise: number;
  collectedMonthlyRentPaise: number;
  outstandingRentPaise: number;
}
