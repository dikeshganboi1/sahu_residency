"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Edit, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { formatPaiseToINR } from "@/lib/format";
import type { AdminRoom } from "@/modules/rooms/admin-queries";
import {
  createMaintenanceAction,
  updateMaintenanceAction,
} from "../admin-actions";
import type {
  AdminMaintenanceRecord,
  MaintenancePriority,
  MaintenanceStatus,
} from "../admin-queries";

const STATUS_BADGE: Record<MaintenanceStatus, string> = {
  open: "bg-status-overdue text-white",
  in_progress: "bg-status-pending text-white",
  completed: "bg-status-available text-white",
  cancelled: "bg-secondary text-secondary-foreground",
};

const PRIORITY_LABELS: Record<MaintenancePriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

const MAINTENANCE_STATUS_LABELS: Record<MaintenanceStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function AdminMaintenanceManager({
  records,
  rooms,
}: {
  records: AdminMaintenanceRecord[];
  rooms: AdminRoom[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminMaintenanceRecord | null>(null);
  const [roomId, setRoomId] = useState("NONE");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<MaintenancePriority>("medium");
  const [status, setStatus] = useState<MaintenanceStatus>("open");
  const [costRupees, setCostRupees] = useState("");
  const [completedAt, setCompletedAt] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selectedRoom = rooms.find((r) => r.id === roomId);
  const selectedRoomLabel =
    roomId === "NONE"
      ? "Property-Wide / Common"
      : selectedRoom
        ? `Room ${selectedRoom.roomNumber} — ${selectedRoom.title}`
        : "Property-Wide / Common";

  function openNew() {
    setEditing(null);
    setRoomId("NONE");
    setTitle("");
    setDescription("");
    setPriority("medium");
    setStatus("open");
    setCostRupees("");
    setCompletedAt("");
    setError(null);
    setDialogOpen(true);
  }

  function openEdit(rec: AdminMaintenanceRecord) {
    setEditing(rec);
    setRoomId(rec.roomId ?? "NONE");
    setTitle(rec.title);
    setDescription(rec.description);
    setPriority(rec.priority);
    setStatus(rec.status);
    setCostRupees(rec.costPaise !== null ? String(rec.costPaise / 100) : "");
    setCompletedAt(rec.completedAt ? rec.completedAt.slice(0, 10) : "");
    setError(null);
    setDialogOpen(true);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const payload = {
      roomId: roomId === "NONE" ? null : roomId,
      title,
      description,
      priority,
      status,
      costRupees: costRupees.trim() ? Number(costRupees) : null,
      completedAt: completedAt || null,
    };

    startTransition(async () => {
      const res = editing
        ? await updateMaintenanceAction(editing.id, payload)
        : await createMaintenanceAction(payload);

      if (!res.ok) {
        setError(res.error ?? "Failed to save maintenance record.");
        return;
      }
      setDialogOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          type="button"
          onClick={openNew}
          className="bg-accent text-accent-foreground hover:bg-accent/90"
        >
          <Plus className="h-4 w-4" />
          Log Maintenance Issue
        </Button>
      </div>

      <Card className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Issue</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Cost</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No maintenance records logged yet.
                </TableCell>
              </TableRow>
            ) : (
              records.map((rec) => (
                <TableRow key={rec.id}>
                  <TableCell>
                    <p className="font-medium text-foreground">{rec.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Logged {formatIstDate(rec.createdAt)}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs">
                    {rec.roomNumber ? `Room ${rec.roomNumber}` : "Common Area"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {rec.priority}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={`${STATUS_BADGE[rec.status]} capitalize`}
                    >
                      {rec.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium">
                    {rec.costPaise !== null
                      ? formatPaiseToINR(rec.costPaise)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(rec)}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">
              {editing ? "Update Maintenance Record" : "Log Maintenance Issue"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="m-title">Title *</Label>
              <Input
                id="m-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Room (Optional)</Label>
              <Select
                value={roomId}
                onValueChange={(val) => setRoomId(val ?? "NONE")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{selectedRoomLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Property-Wide / Common</SelectItem>
                  {rooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      Room {r.roomNumber} — {r.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select
                  value={priority}
                  onValueChange={(val) => {
                    if (val) setPriority(val as MaintenancePriority);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{PRIORITY_LABELS[priority]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={status}
                  onValueChange={(val) => {
                    if (val) setStatus(val as MaintenanceStatus);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {MAINTENANCE_STATUS_LABELS[status]}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="m-cost">Repair Cost (INR, Optional)</Label>
                <Input
                  id="m-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={costRupees}
                  onChange={(e) => setCostRupees(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="m-completed">Completion Date (Optional)</Label>
                <Input
                  id="m-completed"
                  type="date"
                  value={completedAt}
                  onChange={(e) => setCompletedAt(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="m-desc">Description *</Label>
              <Textarea
                id="m-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Saving..." : "Save Maintenance Record"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
