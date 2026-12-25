"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Edit, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
import type { AdminRoom } from "@/modules/rooms/admin-queries";
import { updateInquiryAction } from "../admin-actions";
import type { AdminInquiry, InquiryStatus } from "../admin-queries";

const STATUS_BADGE: Record<InquiryStatus, string> = {
  new: "bg-accent text-accent-foreground",
  contacted: "bg-status-pending text-white",
  visit_scheduled: "bg-status-pending text-white",
  interested: "bg-status-available text-white",
  converted: "bg-status-available text-white",
  closed: "bg-secondary text-secondary-foreground",
};

const INQUIRY_STATUS_LABELS: Record<string, string> = {
  ALL: "All Statuses",
  new: "New",
  contacted: "Contacted",
  visit_scheduled: "Visit Scheduled",
  interested: "Interested",
  converted: "Converted",
  closed: "Closed",
};

export function AdminInquiriesManager({
  inquiries,
  rooms,
}: {
  inquiries: AdminInquiry[];
  rooms: AdminRoom[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [editing, setEditing] = useState<AdminInquiry | null>(null);
  const [editStatus, setEditStatus] = useState<InquiryStatus>("new");
  const [editRoomId, setEditRoomId] = useState<string>("NONE");
  const [editNotes, setEditNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selectedRoom = rooms.find((r) => r.id === editRoomId);
  const selectedRoomLabel =
    editRoomId === "NONE"
      ? "No linked room"
      : selectedRoom
        ? `Room ${selectedRoom.roomNumber} — ${selectedRoom.title}`
        : "No linked room";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (statusFilter !== "ALL" && inq.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inq.name.toLowerCase().includes(q) ||
        inq.phone.toLowerCase().includes(q) ||
        inq.message.toLowerCase().includes(q)
      );
    });
  }, [inquiries, search, statusFilter]);

  function openEdit(inq: AdminInquiry) {
    setEditing(inq);
    setEditStatus(inq.status);
    setEditRoomId(inq.roomId ?? "NONE");
    setEditNotes(inq.notes ?? "");
    setError(null);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setError(null);

    startTransition(async () => {
      const res = await updateInquiryAction(editing.id, {
        status: editStatus,
        roomId: editRoomId === "NONE" ? null : editRoomId,
        notes: editNotes.trim() || null,
      });
      if (!res.ok) {
        setError(res.error ?? "Failed to update inquiry.");
        return;
      }
      setEditing(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <Card className="bg-card">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search name, phone, or message..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) => setStatusFilter(val ?? "ALL")}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All Statuses">
                {INQUIRY_STATUS_LABELS[statusFilter] ?? "All Statuses"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="contacted">Contacted</SelectItem>
              <SelectItem value="visit_scheduled">Visit Scheduled</SelectItem>
              <SelectItem value="interested">Interested</SelectItem>
              <SelectItem value="converted">Converted</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Status</TableHead>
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
                  No inquiries found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((inq) => (
                <TableRow key={inq.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatIstDate(inq.createdAt)}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-foreground">{inq.name}</p>
                    <p className="text-xs text-muted-foreground">{inq.phone}</p>
                  </TableCell>
                  <TableCell className="text-xs">
                    {inq.roomNumber
                      ? `Room ${inq.roomNumber}`
                      : inq.roomSlug || "General"}
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                    {inq.message}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={`${STATUS_BADGE[inq.status]} capitalize`}
                    >
                      {inq.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(inq)}
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Manage
                      </Button>
                      <Link
                        href="/admin/tenancies/new"
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        Tenancy
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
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
              Manage Inquiry — {editing?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="rounded-lg border border-border bg-background p-3 text-xs text-muted-foreground">
              {editing?.message}
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={editStatus}
                onValueChange={(val) => {
                  if (val) setEditStatus(val as InquiryStatus);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {INQUIRY_STATUS_LABELS[editStatus] ?? editStatus}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="contacted">Contacted</SelectItem>
                  <SelectItem value="visit_scheduled">
                    Visit Scheduled
                  </SelectItem>
                  <SelectItem value="interested">Interested</SelectItem>
                  <SelectItem value="converted">Converted</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Link Room (Optional)</Label>
              <Select
                value={editRoomId}
                onValueChange={(val) => setEditRoomId(val ?? "NONE")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{selectedRoomLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">No linked room</SelectItem>
                  {rooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      Room {r.roomNumber} — {r.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inq-notes">Follow-up Notes</Label>
              <Textarea
                id="inq-notes"
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Saving..." : "Save Inquiry"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
