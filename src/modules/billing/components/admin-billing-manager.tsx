"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Download,
  FileText,
  IndianRupee,
  MessageSquare,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatBillingMonth, formatIstDate } from "@/lib/date-ist";
import { formatPaiseToINR } from "@/lib/format";
import type { AdminTenancy } from "@/modules/tenancies/types";
import {
  generateMonthlyInvoicesAction,
  recordPaymentAction,
  updateInvoiceLineItemsAction,
  voidInvoiceAction,
  voidPaymentAction,
} from "../admin-actions";
import type {
  AdminPayment,
  AdminRentInvoice,
  InvoiceLineItemType,
  PaymentMethod,
} from "../types";

const INVOICE_BADGE: Record<AdminRentInvoice["status"], string> = {
  paid: "bg-status-available text-white",
  partial: "bg-status-pending text-white",
  unpaid: "bg-status-overdue text-white",
  void: "bg-secondary text-secondary-foreground",
};

const LINE_ITEM_LABELS: Record<InvoiceLineItemType, string> = {
  base_rent: "Base Rent",
  electricity_fixed: "Electricity (Fixed)",
  electricity_meter: "Electricity (Meter)",
  water: "Water",
  maintenance: "Maintenance",
  adjustment: "Adjustment",
};

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  upi: "UPI",
  bank_transfer: "Bank Transfer",
  cheque: "Cheque",
  other: "Other",
};

const INVOICE_STATUS_LABELS: Record<string, string> = {
  ALL: "All Statuses",
  unpaid: "Unpaid",
  partial: "Partial",
  paid: "Paid",
  void: "Void",
};

interface EditableLineItem {
  label: string;
  type: InvoiceLineItemType;
  amountRupees: string;
}

export function AdminBillingManager({
  invoices,
  payments,
  activeTenancies,
  defaultMonth,
}: {
  invoices: AdminRentInvoice[];
  payments: AdminPayment[];
  activeTenancies: AdminTenancy[];
  defaultMonth: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Filters
  const [monthFilter, setMonthFilter] = useState(defaultMonth);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [bulkMonth, setBulkMonth] = useState(defaultMonth);
  const [banner, setBanner] = useState<string | null>(null);

  // Edit Line Items Dialog
  const [editingInvoice, setEditingInvoice] = useState<AdminRentInvoice | null>(
    null
  );
  const [editItems, setEditItems] = useState<EditableLineItem[]>([]);
  const [meterPrev, setMeterPrev] = useState("");
  const [meterCurr, setMeterCurr] = useState("");
  const [meterRate, setMeterRate] = useState("");
  const [itemsError, setItemsError] = useState<string | null>(null);

  // Record Payment Dialog
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [payTenancyId, setPayTenancyId] = useState(
    activeTenancies[0]?.id ?? ""
  );
  const [payInvoiceId, setPayInvoiceId] = useState<string>("");
  const [payAmountRupees, setPayAmountRupees] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("upi");
  const [payRef, setPayRef] = useState("");
  const [payDate, setPayDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [payNotes, setPayNotes] = useState("");
  const [payError, setPayError] = useState<string | null>(null);

  // Void Payment Confirmation
  const [voidingPayment, setVoidingPayment] = useState<AdminPayment | null>(
    null
  );

  const dueByTenancy = useMemo(() => {
    const map = new Map<string, number>();
    for (const inv of invoices) {
      if (inv.status === "unpaid" || inv.status === "partial") {
        map.set(
          inv.tenancyId,
          (map.get(inv.tenancyId) ?? 0) + inv.balancePaise
        );
      }
    }
    return map;
  }, [invoices]);

  function getTenancyLabel(t: AdminTenancy): string {
    const due = dueByTenancy.get(t.id) ?? 0;
    return due > 0
      ? `Room ${t.roomNumber} — ${t.tenantName} (Due: ${formatPaiseToINR(due)})`
      : `Room ${t.roomNumber} — ${t.tenantName}`;
  }

  const selectedPayTenancy = activeTenancies.find((t) => t.id === payTenancyId);
  const selectedPayTenancyLabel = selectedPayTenancy
    ? getTenancyLabel(selectedPayTenancy)
    : "Select tenancy";

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (monthFilter && inv.billingMonth !== monthFilter) return false;
      if (statusFilter !== "ALL" && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.roomNumber.toLowerCase().includes(q) ||
        inv.tenantName.toLowerCase().includes(q)
      );
    });
  }, [invoices, monthFilter, statusFilter, search]);

  function handleBulkGenerate() {
    setBanner(null);
    startTransition(async () => {
      const res = await generateMonthlyInvoicesAction(bulkMonth);
      if (!res.ok || !res.data) {
        setBanner(res.error ?? "Failed to generate invoices.");
        return;
      }
      setBanner(
        `Generated ${res.data.createdCount} invoice(s) for ${formatBillingMonth(
          bulkMonth
        )} (${res.data.skippedCount} skipped as already generated).`
      );
      setMonthFilter(bulkMonth);
      router.refresh();
    });
  }

  function openItemsDialog(inv: AdminRentInvoice) {
    setEditingInvoice(inv);
    setEditItems(
      inv.lineItems.map((item) => ({
        label: item.label,
        type: item.type,
        amountRupees: String(item.amountPaise / 100),
      }))
    );
    setMeterPrev("");
    setMeterCurr("");
    setMeterRate("");
    setItemsError(null);
  }

  function handleAddMeterCharge() {
    const prev = Number(meterPrev);
    const curr = Number(meterCurr);
    const rate = Number(meterRate);
    if (!Number.isFinite(prev) || !Number.isFinite(curr) || curr < prev || rate <= 0) {
      setItemsError("Enter valid meter readings (Current >= Previous) and positive rate.");
      return;
    }
    const units = curr - prev;
    const totalRupees = Math.round(units * rate * 100) / 100;
    setEditItems((prevItems) => [
      ...prevItems,
      {
        label: `Electricity (${units} units @ Rs.${rate}/unit)`,
        type: "electricity_meter",
        amountRupees: String(totalRupees),
      },
    ]);
    setMeterPrev("");
    setMeterCurr("");
    setMeterRate("");
    setItemsError(null);
  }

  function handleSaveLineItems(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingInvoice) return;
    setItemsError(null);

    startTransition(async () => {
      const res = await updateInvoiceLineItemsAction(
        editingInvoice.id,
        editItems.map((i) => ({
          label: i.label,
          type: i.type,
          amountRupees: Number(i.amountRupees),
        }))
      );
      if (!res.ok) {
        setItemsError(res.error ?? "Failed to update line items.");
        return;
      }
      setEditingInvoice(null);
      router.refresh();
    });
  }

  function openRecordPaymentForInvoice(inv: AdminRentInvoice) {
    setPayTenancyId(inv.tenancyId);
    setPayInvoiceId(inv.id);
    setPayAmountRupees(String(inv.balancePaise / 100));
    setPayMethod("upi");
    setPayRef("");
    setPayNotes("");
    setPayError(null);
    setPaymentDialogOpen(true);
  }

  function handleRecordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPayError(null);

    startTransition(async () => {
      const res = await recordPaymentAction({
        tenancyId: payTenancyId,
        invoiceId: payInvoiceId || undefined,
        amountRupees: Number(payAmountRupees),
        method: payMethod,
        reference: payRef.trim() || null,
        paidAt: payDate,
        notes: payNotes.trim() || null,
      });

      if (!res.ok || !res.data) {
        setPayError(res.error ?? "Failed to record payment.");
        return;
      }

      setPaymentDialogOpen(false);
      setBanner(`Recorded payment — Receipt ${res.data.receiptNumber}.`);
      router.refresh();
    });
  }

  function handleVoidInvoice(invoiceId: string) {
    setBanner(null);
    startTransition(async () => {
      const res = await voidInvoiceAction(invoiceId);
      if (!res.ok) setBanner(res.error ?? "Unable to void invoice.");
      router.refresh();
    });
  }

  function handleConfirmVoidPayment() {
    if (!voidingPayment) return;
    startTransition(async () => {
      const res = await voidPaymentAction(voidingPayment.id);
      if (!res.ok) setBanner(res.error ?? "Unable to void payment.");
      else setBanner(`Payment ${voidingPayment.receiptNumber} voided.`);
      setVoidingPayment(null);
      router.refresh();
    });
  }

  function buildWhatsAppShareUrl(payment: AdminPayment): string {
    const months = payment.allocations
      .map((a) => formatBillingMonth(a.billingMonth))
      .join(", ");
    const text = `Sahu Residency — Rent Receipt ${payment.receiptNumber}\nTenant: ${payment.tenantName} (Room ${payment.roomNumber})\nAmount Received: ${formatPaiseToINR(payment.amountPaise)}\nDate: ${formatIstDate(payment.paidAt)}\nMethod: ${payment.method.toUpperCase()}${months ? `\nFor: ${months}` : ""}`;
    const phoneDigits = payment.tenantPhone.replace(/\D/g, "");
    const base = phoneDigits
      ? `https://wa.me/${phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits}`
      : "https://wa.me/";
    return `${base}?text=${encodeURIComponent(text)}`;
  }

  return (
    <div className="space-y-6">
      {banner && (
        <p className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-status-available" />
          {banner}
        </p>
      )}

      <Tabs defaultValue="invoices" className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="invoices">Rent Invoices</TabsTrigger>
            <TabsTrigger value="payments">Payment History</TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="month"
              value={bulkMonth}
              onChange={(e) => setBulkMonth(e.target.value)}
              className="w-40"
              aria-label="Billing month to generate"
            />
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={handleBulkGenerate}
            >
              <Plus className="h-4 w-4" />
              Generate Month
            </Button>
            <Button
              type="button"
              disabled={activeTenancies.length === 0}
              onClick={() => {
                setPayTenancyId(activeTenancies[0]?.id ?? "");
                setPayInvoiceId("");
                setPayAmountRupees("");
                setPayError(null);
                setPaymentDialogOpen(true);
              }}
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              <IndianRupee className="h-4 w-4" />
              Record Payment
            </Button>
          </div>
        </div>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-4">
          <Card className="bg-card">
            <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search room or tenant..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <Input
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="w-44"
                aria-label="Filter by month"
              />
              {monthFilter && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setMonthFilter("")}
                >
                  All Months
                </Button>
              )}

              <Select
                value={statusFilter}
                onValueChange={(val) => setStatusFilter(val ?? "ALL")}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Statuses">
                    {INVOICE_STATUS_LABELS[statusFilter] ?? "All Statuses"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                  <SelectItem value="partial">Partial</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="void">Void</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card className="bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead>Room &amp; Tenant</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      No invoices found for the selected filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredInvoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">
                        {formatBillingMonth(inv.billingMonth)}
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">Room {inv.roomNumber}</p>
                        <p className="text-xs text-muted-foreground">
                          {inv.tenantName}
                        </p>
                      </TableCell>
                      <TableCell>{formatPaiseToINR(inv.totalPaise)}</TableCell>
                      <TableCell>{formatPaiseToINR(inv.paidPaise)}</TableCell>
                      <TableCell className="font-semibold">
                        {formatPaiseToINR(inv.balancePaise)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={`${INVOICE_BADGE[inv.status]} capitalize`}
                        >
                          {inv.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          {(inv.status === "unpaid" ||
                            inv.status === "partial") && (
                            <>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => openItemsDialog(inv)}
                              >
                                Charges
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => openRecordPaymentForInvoice(inv)}
                                className="bg-accent text-accent-foreground hover:bg-accent/90"
                              >
                                Pay
                              </Button>
                            </>
                          )}
                          {inv.status === "unpaid" && inv.paidPaise === 0 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleVoidInvoice(inv.id)}
                            >
                              Void
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* Payment History Tab */}
        <TabsContent value="payments">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="font-heading text-xl">
                Offline Payment History
              </CardTitle>
              <CardDescription>
                View/download PDF rent receipts, share via WhatsApp, or void
                mistaken entries.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Receipt #</TableHead>
                    <TableHead>Date (IST)</TableHead>
                    <TableHead>Tenant &amp; Room</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Receipt &amp; Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        No payments recorded yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    payments.map((p) => (
                      <TableRow
                        key={p.id}
                        className={p.isVoided ? "opacity-60" : ""}
                      >
                        <TableCell className="font-medium">
                          {p.receiptNumber}
                        </TableCell>
                        <TableCell className="text-sm">
                          {formatIstDate(p.paidAt)}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">{p.tenantName}</p>
                          <p className="text-xs text-muted-foreground">
                            Room {p.roomNumber}
                          </p>
                        </TableCell>
                        <TableCell className="font-semibold">
                          {formatPaiseToINR(p.amountPaise)}
                        </TableCell>
                        <TableCell className="text-xs uppercase">
                          {p.method}
                          {p.reference ? ` (${p.reference})` : ""}
                        </TableCell>
                        <TableCell>
                          {p.isVoided ? (
                            <Badge variant="destructive">Voided</Badge>
                          ) : (
                            <Badge className="bg-status-available text-white">
                              Recorded
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1.5">
                            <a
                              href={`/api/admin/receipts/${p.id}/pdf`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-xs font-medium hover:bg-secondary"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              PDF
                            </a>
                            <a
                              href={`/api/admin/receipts/${p.id}/pdf?download=1`}
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-xs font-medium hover:bg-secondary"
                              aria-label={`Download ${p.receiptNumber}`}
                            >
                              <Download className="h-3.5 w-3.5" />
                            </a>
                            {!p.isVoided && (
                              <>
                                <a
                                  href={buildWhatsAppShareUrl(p)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-xs font-medium hover:bg-secondary"
                                >
                                  <MessageSquare className="h-3.5 w-3.5 text-status-available" />
                                  WhatsApp
                                </a>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  disabled={isPending}
                                  onClick={() => setVoidingPayment(p)}
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                  Void
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Line Items Dialog */}
      <Dialog
        open={Boolean(editingInvoice)}
        onOpenChange={(open) => {
          if (!open) setEditingInvoice(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl w-full">
          <DialogHeader>
            <DialogTitle className="font-heading">
              Edit Charges — Room {editingInvoice?.roomNumber} (
              {editingInvoice
                ? formatBillingMonth(editingInvoice.billingMonth)
                : ""}
              )
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveLineItems} className="space-y-4">
            <div className="space-y-2">
              {editItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <Input
                    className="sm:col-span-5"
                    placeholder="Label"
                    value={item.label}
                    onChange={(e) => {
                      const next = [...editItems];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setEditItems(next);
                    }}
                  />
                  <div className="sm:col-span-4">
                    <Select
                      value={item.type}
                      onValueChange={(val) => {
                        if (!val) return;
                        const next = [...editItems];
                        next[idx] = {
                          ...next[idx],
                          type: val as InvoiceLineItemType,
                        };
                        setEditItems(next);
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue>
                          {LINE_ITEM_LABELS[item.type]}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="base_rent">Base Rent</SelectItem>
                        <SelectItem value="electricity_fixed">
                          Electricity (Fixed)
                        </SelectItem>
                        <SelectItem value="electricity_meter">
                          Electricity (Meter)
                        </SelectItem>
                        <SelectItem value="water">Water</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                        <SelectItem value="adjustment">Adjustment</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Input
                    className="sm:col-span-2"
                    type="number"
                    step="0.01"
                    value={item.amountRupees}
                    onChange={(e) => {
                      const next = [...editItems];
                      next[idx] = {
                        ...next[idx],
                        amountRupees: e.target.value,
                      };
                      setEditItems(next);
                    }}
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon-sm"
                    disabled={editItems.length <= 1}
                    onClick={() =>
                      setEditItems(editItems.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setEditItems([
                    ...editItems,
                    { label: "", type: "adjustment", amountRupees: "0" },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Line Item
              </Button>
            </div>

            {/* Meter Reading Helper */}
            <div className="space-y-2 rounded-lg border border-border bg-background p-3">
              <p className="text-xs font-semibold text-foreground">
                Electricity Meter Helper
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <Input
                  type="number"
                  placeholder="Prev Reading"
                  value={meterPrev}
                  onChange={(e) => setMeterPrev(e.target.value)}
                />
                <Input
                  type="number"
                  placeholder="Curr Reading"
                  value={meterCurr}
                  onChange={(e) => setMeterCurr(e.target.value)}
                />
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Rate / unit (INR)"
                  value={meterRate}
                  onChange={(e) => setMeterRate(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddMeterCharge}
                >
                  Add Meter Charge
                </Button>
              </div>
            </div>

            {itemsError && (
              <p className="text-xs text-destructive">{itemsError}</p>
            )}

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Saving..." : "Save Invoice Charges"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">
              Record Offline Payment
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Active Tenancy *</Label>
              <Select
                value={payTenancyId}
                onValueChange={(val) => {
                  if (val) setPayTenancyId(val);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select tenancy">
                    {selectedPayTenancyLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {activeTenancies.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {getTenancyLabel(t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pay-amount">Amount Received (INR) *</Label>
                <Input
                  id="pay-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={payAmountRupees}
                  onChange={(e) => setPayAmountRupees(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pay-date">Payment Date *</Label>
                <Input
                  id="pay-date"
                  type="date"
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Payment Method *</Label>
                <Select
                  value={payMethod}
                  onValueChange={(val) => {
                    if (val) setPayMethod(val as PaymentMethod);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {PAYMENT_METHOD_LABELS[payMethod]}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pay-ref">Reference / UTR (Optional)</Label>
                <Input
                  id="pay-ref"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-notes">Notes (Optional)</Label>
              <Textarea
                id="pay-notes"
                rows={2}
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
              />
            </div>

            {payError && <p className="text-xs text-destructive">{payError}</p>}

            <Button
              type="submit"
              disabled={isPending}
              className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
            >
              {isPending ? "Recording..." : "Record Payment & Issue Receipt"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Void Payment Confirmation Dialog */}
      <Dialog
        open={Boolean(voidingPayment)}
        onOpenChange={(open) => {
          if (!open) setVoidingPayment(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">
              Void Payment {voidingPayment?.receiptNumber}?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will mark receipt{" "}
            <strong>{voidingPayment?.receiptNumber}</strong> as voided and
            reverse{" "}
            <strong>
              {voidingPayment
                ? formatPaiseToINR(voidingPayment.amountPaise)
                : ""}
            </strong>{" "}
            from its allocated invoices. The payment record is preserved for
            audit history.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setVoidingPayment(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirmVoidPayment}
            >
              Confirm Void
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
