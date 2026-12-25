"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { formatIstDate } from "@/lib/date-ist";
import { formatPaiseToINR } from "@/lib/format";
import { recordDepositTransactionAction } from "../admin-actions";
import type {
  DepositTransactionType,
  TenancyDepositSummary,
} from "../types";

const DEPOSIT_METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  upi: "UPI",
  bank_transfer: "Bank Transfer",
  cheque: "Cheque",
  adjustment: "Ledger Adjustment",
};

export function AdminDepositsManager({
  ledgers,
}: {
  ledgers: TenancyDepositSummary[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTenancyId, setSelectedTenancyId] = useState("");
  const [txType, setTxType] = useState<DepositTransactionType>("collection");
  const [amountRupees, setAmountRupees] = useState("");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState("cash");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  function openTxDialog(
    ledger: TenancyDepositSummary,
    type: DepositTransactionType
  ) {
    setSelectedTenancyId(ledger.tenancyId);
    setTxType(type);
    setAmountRupees(
      type === "collection"
        ? String(
            Math.max(
              0,
              ledger.agreedDepositPaise - ledger.totalCollectedPaise
            ) / 100
          )
        : String(ledger.netHeldPaise / 100)
    );
    setReason(
      type === "collection"
        ? "Security deposit collection"
        : type === "refund"
          ? "Move-out deposit refund"
          : ""
    );
    setMethod("cash");
    setNotes("");
    setError(null);
    setDialogOpen(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await recordDepositTransactionAction({
        tenancyId: selectedTenancyId,
        type: txType,
        amountRupees: Number(amountRupees),
        reason,
        date,
        method,
        notes: notes.trim() || null,
      });

      if (!res.ok) {
        setError(res.error ?? "Failed to record deposit transaction.");
        return;
      }

      setDialogOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {ledgers.length === 0 ? (
        <Card className="border-dashed bg-card">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No tenancies found. Create a tenancy first to track security
            deposits.
          </CardContent>
        </Card>
      ) : (
        ledgers.map((ledger) => (
          <Card key={ledger.tenancyId} className="bg-card">
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="font-heading text-lg">
                    Room {ledger.roomNumber} — {ledger.tenantName}
                  </CardTitle>
                  <Badge variant="outline" className="capitalize">
                    {ledger.tenancyStatus}
                  </Badge>
                </div>
                <CardDescription>{ledger.tenantPhone}</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => openTxDialog(ledger, "collection")}
                  className="bg-accent text-accent-foreground hover:bg-accent/90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Collection
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={ledger.netHeldPaise <= 0}
                  onClick={() => openTxDialog(ledger, "deduction")}
                >
                  Deduction
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={ledger.netHeldPaise <= 0}
                  onClick={() => openTxDialog(ledger, "refund")}
                >
                  Refund
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-5">
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-[11px] uppercase text-muted-foreground">
                    Agreed
                  </p>
                  <p className="font-heading text-base font-semibold">
                    {formatPaiseToINR(ledger.agreedDepositPaise)}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-[11px] uppercase text-muted-foreground">
                    Collected
                  </p>
                  <p className="font-heading text-base font-semibold text-status-available">
                    {formatPaiseToINR(ledger.totalCollectedPaise)}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-[11px] uppercase text-muted-foreground">
                    Deductions
                  </p>
                  <p className="font-heading text-base font-semibold text-status-overdue">
                    {formatPaiseToINR(ledger.totalDeductionsPaise)}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-[11px] uppercase text-muted-foreground">
                    Refunded
                  </p>
                  <p className="font-heading text-base font-semibold">
                    {formatPaiseToINR(ledger.totalRefundedPaise)}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-[11px] uppercase text-muted-foreground">
                    Net Held
                  </p>
                  <p className="font-heading text-base font-bold text-foreground">
                    {formatPaiseToINR(ledger.netHeldPaise)}
                  </p>
                </div>
              </div>

              {ledger.transactions.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Transactions
                  </p>
                  {ledger.transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-medium capitalize text-foreground">
                          {tx.type}
                        </span>{" "}
                        — {tx.reason}{" "}
                        <span className="text-muted-foreground">
                          ({formatIstDate(tx.date)}, {tx.method})
                        </span>
                      </div>
                      <span className="font-semibold">
                        {formatPaiseToINR(tx.amountPaise)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading capitalize">
              Record Deposit {txType}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="dep-amount">Amount (INR) *</Label>
                <Input
                  id="dep-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dep-date">Date *</Label>
                <Input
                  id="dep-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dep-reason">Reason *</Label>
              <Input
                id="dep-reason"
                required
                placeholder="e.g., Initial deposit, painting deduction"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Method *</Label>
              <Select
                value={method}
                onValueChange={(val) => {
                  if (val) setMethod(val);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {DEPOSIT_METHOD_LABELS[method] ?? method}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="adjustment">Ledger Adjustment</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dep-notes">Notes (Optional)</Label>
              <Textarea
                id="dep-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Saving..." : "Record Transaction"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
