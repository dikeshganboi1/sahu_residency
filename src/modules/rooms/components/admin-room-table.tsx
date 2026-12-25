"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, Edit, Search } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPaiseToINR } from "@/lib/format";
import {
  archiveRoomAction,
  toggleRoomPublishedAction,
  updateRoomAvailabilityAction,
} from "../admin-actions";
import type { AdminRoom } from "../admin-queries";
import type { RoomAvailabilityStatus } from "../types";
import { RoomAvailabilityBadge } from "./room-status-badge";

export function AdminRoomTable({ rooms }: { rooms: AdminRoom[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [showArchived, setShowArchived] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter((room) => {
      if (!showArchived && room.isArchived) return false;
      if (statusFilter !== "ALL" && room.availabilityStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        room.roomNumber.toLowerCase().includes(q) ||
        room.title.toLowerCase().includes(q) ||
        room.roomType.toLowerCase().includes(q)
      );
    });
  }, [rooms, search, statusFilter, showArchived]);

  function handleTogglePublished(roomId: string, checked: boolean) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleRoomPublishedAction(roomId, checked);
      if (!res.ok) setFeedback(res.error ?? "Failed to update publish state.");
    });
  }

  function handleArchive(roomId: string, isArchived: boolean) {
    setFeedback(null);
    startTransition(async () => {
      const res = await archiveRoomAction(roomId, isArchived);
      if (!res.ok) setFeedback(res.error ?? "Failed to update archive state.");
    });
  }

  function handleStatusChange(
    roomId: string,
    status: RoomAvailabilityStatus
  ) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateRoomAvailabilityAction(roomId, status);
      if (!res.ok) setFeedback(res.error ?? "Failed to update status.");
    });
  }

  return (
    <div className="space-y-4">
      <Card className="bg-card">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search room #, title, or type..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(val ?? "ALL")}
            >
              <SelectTrigger className="w-44">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="available_soon">Available Soon</SelectItem>
                <SelectItem value="reserved">Reserved</SelectItem>
                <SelectItem value="occupied">Occupied</SelectItem>
                <SelectItem value="under_maintenance">
                  Under Maintenance
                </SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <Switch
                checked={showArchived}
                onCheckedChange={setShowArchived}
              />
              Show Archived
            </label>
          </div>
        </CardContent>
      </Card>

      {feedback && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {feedback}
        </p>
      )}

      <Card className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Room</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Monthly Rent</TableHead>
              <TableHead>Deposit</TableHead>
              <TableHead>Availability</TableHead>
              <TableHead>Published</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRooms.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No rooms found. Add your first room to get started.
                </TableCell>
              </TableRow>
            ) : (
              filteredRooms.map((room) => (
                <TableRow key={room.id} className={room.isArchived ? "opacity-60" : ""}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-foreground">
                        {room.roomNumber} — {room.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        /{room.slug}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{room.roomType}</TableCell>
                  <TableCell className="font-medium">
                    {formatPaiseToINR(room.monthlyRentPaise)}
                  </TableCell>
                  <TableCell>
                    {formatPaiseToINR(room.securityDepositPaise)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <RoomAvailabilityBadge status={room.availabilityStatus} />
                      <Select
                        disabled={isPending || room.isArchived}
                        value={room.availabilityStatus}
                        onValueChange={(val) => {
                          if (val) {
                            handleStatusChange(
                              room.id,
                              val as RoomAvailabilityStatus
                            );
                          }
                        }}
                      >
                        <SelectTrigger className="h-7 w-36 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="available">Available</SelectItem>
                          <SelectItem value="available_soon">
                            Available Soon
                          </SelectItem>
                          <SelectItem value="reserved">Reserved</SelectItem>
                          <SelectItem value="occupied">Occupied</SelectItem>
                          <SelectItem value="under_maintenance">
                            Under Maintenance
                          </SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Switch
                      disabled={isPending || room.isArchived}
                      checked={room.isPublished}
                      onCheckedChange={(checked) =>
                        handleTogglePublished(room.id, checked)
                      }
                      aria-label={`Publish ${room.title}`}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/rooms/${room.id}/edit`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          handleArchive(room.id, !room.isArchived)
                        }
                      >
                        {room.isArchived ? (
                          <>
                            <ArchiveRestore className="h-3.5 w-3.5" />
                            Restore
                          </>
                        ) : (
                          <>
                            <Archive className="h-3.5 w-3.5" />
                            Archive
                          </>
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
