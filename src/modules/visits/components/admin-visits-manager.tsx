"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Edit } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { formatIstDate } from "@/lib/date-ist";
import { updateVisitAction } from "../admin-actions";
import type { AdminPropertyVisit, VisitStatus } from "../admin-queries";

const VISIT_BADGE: Record<VisitStatus, string> = {
  requested: "bg-status-pending text-white",
  confirmed: "bg-status-available text-white",
  rescheduled: "bg-accent text-accent-foreground",
  completed: "bg-secondary text-secondary-foreground",
  cancelled: "bg-status-overdue text-white",
};

const VISIT_STATUS_LABELS: Record<string, string> = {
  ALL: "All Statuses",
  requested: "Requested",
  confirmed: "Confirmed",
  rescheduled: "Rescheduled",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function AdminVisitsManager({
  visits,
}: {
  visits: AdminPropertyVisit[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [editing, setEditing] = useState<AdminPropertyVisit | null>(null);
  const [editStatus, setEditStatus] = useState<VisitStatus>("confirmed");
  const [editDate, setEditDate] = useState("");
  const [editSlot, setEditSlot] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return visits.filter((v) =>
      statusFilter === "ALL" ? true : v.status === statusFilter
    );
  }, [visits, statusFilter]);

  function openManage(v: AdminPropertyVisit) {
    setEditing(v);
    setEditStatus(v.status);
    setEditDate(v.preferredDate.slice(0, 10));
    setEditSlot(v.preferredTimeSlot);
    setEditNotes(v.notes ?? "");
    setError(null);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setError(null);

    startTransition(async () => {
      const res = await updateVisitAction(editing.id, {
        status: editStatus,
        preferredDate: editDate,
        preferredTimeSlot: editSlot,
        notes: editNotes.trim() || null,
      });
      if (!res.ok) {
        setError(res.error ?? "Failed to update visit.");
        return;
      }
      setEditing(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <Card className="bg-card">
        <CardContent className="flex items-center justify-between pt-6">
          <p className="text-sm text-muted-foreground">
            Filter visit requests by approval status:
          </p>
          <Select
            value={statusFilter}
            onValueChange={(val) => setStatusFilter(val ?? "ALL")}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All Statuses">
                {VISIT_STATUS_LABELS[statusFilter] ?? "All Statuses"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="requested">Requested</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="rescheduled">Rescheduled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Visitor</TableHead>
              <TableHead>Preferred Date &amp; Slot</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No property visit requests found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>
                    <p className="font-medium text-foreground">{v.name}</p>
                    <p className="text-xs text-muted-foreground">{v.phone}</p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">
                      {formatIstDate(v.preferredDate)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {v.preferredTimeSlot}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs">
                    {v.roomNumber
                      ? `Room ${v.roomNumber}`
                      : v.roomSlug || "General"}
                  </TableCell>
                  <TableCell>
                    <Badge className={`${VISIT_BADGE[v.status]} capitalize`}>
                      {v.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openManage(v)}
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Manage
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">
              Manage Visit — {editing?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={editStatus}
                onValueChange={(val) => {
                  if (val) setEditStatus(val as VisitStatus);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {VISIT_STATUS_LABELS[editStatus] ?? editStatus}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="requested">Requested</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="rescheduled">Rescheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="visit-edit-date">Visit Date</Label>
                <Input
                  id="visit-edit-date"
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="visit-edit-slot">Time Slot</Label>
                <Input
                  id="visit-edit-slot"
                  required
                  value={editSlot}
                  onChange={(e) => setEditSlot(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="visit-edit-notes">Notes</Label>
              <Textarea
                id="visit-edit-notes"
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Saving..." : "Update Visit"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
