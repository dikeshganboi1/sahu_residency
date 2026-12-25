"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Download, Edit, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { formatIstDate } from "@/lib/date-ist";
import { formatPaiseToINR } from "@/lib/format";
import type { AdminRoom } from "@/modules/rooms/admin-queries";
import {
  createExpenseAction,
  deleteExpenseAction,
  updateExpenseAction,
} from "../admin-actions";
import type { AdminExpense } from "../admin-queries";

const EXPENSE_METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  upi: "UPI",
  bank_transfer: "Bank Transfer",
  other: "Other",
};

export function AdminExpensesManager({
  expenses,
  categories,
  rooms,
}: {
  expenses: AdminExpense[];
  categories: string[];
  rooms: AdminRoom[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [monthFilter, setMonthFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [roomFilter, setRoomFilter] = useState("ALL");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminExpense | null>(null);
  const [amountRupees, setAmountRupees] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "Maintenance");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState("cash");
  const [roomId, setRoomId] = useState("NONE");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selectedRoomFilter = rooms.find((r) => r.id === roomFilter);
  const selectedRoomFilterLabel =
    roomFilter === "ALL"
      ? "All Rooms"
      : selectedRoomFilter
        ? `Room ${selectedRoomFilter.roomNumber}`
        : "All Rooms";

  const selectedExpenseRoom = rooms.find((r) => r.id === roomId);
  const selectedExpenseRoomLabel =
    roomId === "NONE"
      ? "Property-Wide / General"
      : selectedExpenseRoom
        ? `Room ${selectedExpenseRoom.roomNumber} — ${selectedExpenseRoom.title}`
        : "Property-Wide / General";

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (monthFilter && e.date.slice(0, 7) !== monthFilter) return false;
      if (categoryFilter !== "ALL" && e.category !== categoryFilter) {
        return false;
      }
      if (roomFilter !== "ALL" && e.roomId !== roomFilter) return false;
      return true;
    });
  }, [expenses, monthFilter, categoryFilter, roomFilter]);

  function openNew() {
    setEditing(null);
    setAmountRupees("");
    setCategory(categories[0] ?? "Maintenance");
    setDate(new Date().toISOString().slice(0, 10));
    setMethod("cash");
    setRoomId("NONE");
    setDescription("");
    setError(null);
    setDialogOpen(true);
  }

  function openEdit(exp: AdminExpense) {
    setEditing(exp);
    setAmountRupees(String(exp.amountPaise / 100));
    setCategory(exp.category);
    setDate(exp.date.slice(0, 10));
    setMethod(exp.method);
    setRoomId(exp.roomId ?? "NONE");
    setDescription(exp.description);
    setError(null);
    setDialogOpen(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (editing) {
      startTransition(async () => {
        const res = await updateExpenseAction(editing.id, {
          amountRupees: Number(amountRupees),
          category,
          date,
          method,
          roomId: roomId === "NONE" ? null : roomId,
          description,
        });
        if (!res.ok) {
          setError(res.error ?? "Failed to update expense.");
          return;
        }
        setDialogOpen(false);
        router.refresh();
      });
    } else {
      const formData = new FormData(event.currentTarget);
      const file = formData.get("file");
      if (file instanceof File && file.size > 4 * 1024 * 1024) {
        setError("Receipt attachment must be 4 MB or smaller for upload.");
        return;
      }
      formData.set("category", category);
      formData.set("method", method);
      formData.set("roomId", roomId === "NONE" ? "" : roomId);

      startTransition(async () => {
        const res = await createExpenseAction(formData);
        if (!res.ok) {
          setError(res.error ?? "Failed to create expense.");
          return;
        }
        setDialogOpen(false);
        router.refresh();
      });
    }
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteExpenseAction(id);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <Card className="bg-card">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="w-40"
              aria-label="Filter expenses by month"
            />
            {monthFilter && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setMonthFilter("")}
              >
                Clear Month
              </Button>
            )}

            <Select
              value={categoryFilter}
              onValueChange={(val) => setCategoryFilter(val ?? "ALL")}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={roomFilter}
              onValueChange={(val) => setRoomFilter(val ?? "ALL")}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Rooms">
                  {selectedRoomFilterLabel}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Rooms</SelectItem>
                {rooms.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    Room {r.roomNumber}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            onClick={openNew}
            className="bg-accent text-accent-foreground hover:bg-accent/90"
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date (IST)</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No expenses recorded for the selected filters.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((exp) => (
                <TableRow key={exp.id}>
                  <TableCell className="text-xs">
                    {formatIstDate(exp.date)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{exp.category}</Badge>
                  </TableCell>
                  <TableCell className="text-sm">{exp.description}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {exp.roomNumber ? `Room ${exp.roomNumber}` : "General"}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {formatPaiseToINR(exp.amountPaise)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      {exp.attachmentKey && (
                        <a
                          href={`/api/admin/documents/download?key=${encodeURIComponent(
                            exp.attachmentKey
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center rounded-md border border-border px-2 text-xs hover:bg-secondary"
                          aria-label="Download receipt"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        onClick={() => openEdit(exp)}
                        aria-label="Edit expense"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon-sm"
                        disabled={isPending}
                        onClick={() => handleDelete(exp.id)}
                        aria-label="Delete expense"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">
              {editing ? "Edit Expense" : "Add Property Expense"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="exp-amount">Amount (INR) *</Label>
                <Input
                  id="exp-amount"
                  name="amountRupees"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exp-date">Date *</Label>
                <Input
                  id="exp-date"
                  name="date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Category *</Label>
                <Select
                  value={category}
                  onValueChange={(val) => {
                    if (val) setCategory(val);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {EXPENSE_METHOD_LABELS[method] ?? method}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                      {EXPENSE_METHOD_LABELS[method] ?? method}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Related Room (Optional)</Label>
              <Select
                value={roomId}
                onValueChange={(val) => setRoomId(val ?? "NONE")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{selectedExpenseRoomLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Property-Wide / General</SelectItem>
                  {rooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      Room {r.roomNumber} — {r.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exp-desc">Description *</Label>
              <Input
                id="exp-desc"
                name="description"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {!editing && (
              <div className="space-y-1.5">
                <Label htmlFor="exp-file">Receipt Attachment (Optional)</Label>
                <Input
                  id="exp-file"
                  name="file"
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                />
              </div>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Saving..." : "Save Expense"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
