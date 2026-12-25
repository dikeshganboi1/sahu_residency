"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import type { AdminRoom } from "@/modules/rooms/admin-queries";
import type { AdminTenant } from "@/modules/tenants/types";
import { createTenancyAction } from "../admin-actions";

export function AdminTenancyForm({
  rooms,
  tenants,
  defaultRentDueDay,
}: {
  rooms: AdminRoom[];
  tenants: AdminTenant[];
  defaultRentDueDay: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const availableRooms = rooms.filter((r) => !r.isArchived);
  const activeTenants = tenants.filter((t) => !t.isArchived);

  const [roomId, setRoomId] = useState(availableRooms[0]?.id ?? "");
  const [tenantId, setTenantId] = useState(activeTenants[0]?.id ?? "");

  const selectedRoom = availableRooms.find((r) => r.id === roomId);
  const selectedTenant = activeTenants.find((t) => t.id === tenantId);

  const selectedRoomLabel = selectedRoom
    ? `Room ${selectedRoom.roomNumber} — ${selectedRoom.title} (${selectedRoom.availabilityStatus.replace(/_/g, " ")})`
    : "Select a room";

  const selectedTenantLabel = selectedTenant
    ? `${selectedTenant.fullName} (${selectedTenant.phone})`
    : "Select a tenant";
  const [startDate, setStartDate] = useState("");
  const [expectedEndDate, setExpectedEndDate] = useState("");
  const [agreedRentRupees, setAgreedRentRupees] = useState(
    availableRooms[0] ? String(availableRooms[0].monthlyRentPaise / 100) : ""
  );
  const [agreedDepositRupees, setAgreedDepositRupees] = useState(
    availableRooms[0]
      ? String(availableRooms[0].securityDepositPaise / 100)
      : ""
  );
  const [rentDueDay, setRentDueDay] = useState(String(defaultRentDueDay));
  const [status, setStatus] = useState<"active" | "upcoming">("active");
  const [agreementSignedAt, setAgreementSignedAt] = useState("");
  const [agreementNotes, setAgreementNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleRoomChange(newRoomId: string | null) {
    if (!newRoomId) return;
    setRoomId(newRoomId);
    const room = availableRooms.find((r) => r.id === newRoomId);
    if (room) {
      setAgreedRentRupees(String(room.monthlyRentPaise / 100));
      setAgreedDepositRupees(String(room.securityDepositPaise / 100));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await createTenancyAction({
        roomId,
        tenantId,
        startDate,
        expectedEndDate: expectedEndDate || null,
        agreedRentRupees: Number(agreedRentRupees),
        agreedDepositRupees: Number(agreedDepositRupees),
        rentDueDay: Number(rentDueDay),
        status,
        agreementSignedAt: agreementSignedAt || null,
        agreementNotes: agreementNotes.trim() || null,
      });

      if (!res.ok || !res.data) {
        setError(res.error ?? "Failed to create tenancy.");
        return;
      }

      router.push(`/admin/tenancies/${res.data.id}`);
      router.refresh();
    });
  }

  return (
    <Card className="bg-card">
      <CardHeader>
        <CardTitle className="font-heading text-xl">
          Create Tenancy (Move-In)
        </CardTitle>
        <CardDescription>
          Assign a tenant to a room. Agreed rent and deposit are locked on this
          tenancy independently of future room price edits.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Room *</Label>
              <Select value={roomId} onValueChange={handleRoomChange}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a room">
                    {selectedRoomLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {availableRooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      Room {r.roomNumber} — {r.title} ({r.availabilityStatus.replace(/_/g, " ")})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Tenant *</Label>
              <Select
                value={tenantId}
                onValueChange={(val) => {
                  if (val) setTenantId(val);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a tenant">
                    {selectedTenantLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {activeTenants.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.fullName} ({t.phone})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                id="startDate"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="expectedEndDate">
                Expected End Date (Optional)
              </Label>
              <Input
                id="expectedEndDate"
                type="date"
                value={expectedEndDate}
                onChange={(e) => setExpectedEndDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Tenancy Status *</Label>
              <Select
                value={status}
                onValueChange={(val) => {
                  if (val) setStatus(val as "active" | "upcoming");
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">
                    Active (Marks room Occupied)
                  </SelectItem>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="agreedRentRupees">Agreed Rent (INR) *</Label>
              <Input
                id="agreedRentRupees"
                type="number"
                min={0}
                required
                value={agreedRentRupees}
                onChange={(e) => setAgreedRentRupees(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="agreedDepositRupees">
                Agreed Deposit (INR) *
              </Label>
              <Input
                id="agreedDepositRupees"
                type="number"
                min={0}
                required
                value={agreedDepositRupees}
                onChange={(e) => setAgreedDepositRupees(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rentDueDay">Rent Due Day (1–28) *</Label>
              <Input
                id="rentDueDay"
                type="number"
                min={1}
                max={28}
                required
                value={rentDueDay}
                onChange={(e) => setRentDueDay(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="agreementSignedAt">
                Agreement Signed Date (Optional)
              </Label>
              <Input
                id="agreementSignedAt"
                type="date"
                value={agreementSignedAt}
                onChange={(e) => setAgreementSignedAt(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="agreementNotes">
                Agreement Notes (Optional)
              </Label>
              <Textarea
                id="agreementNotes"
                rows={2}
                value={agreementNotes}
                onChange={(e) => setAgreementNotes(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <Button
              type="submit"
              disabled={
                isPending ||
                availableRooms.length === 0 ||
                activeTenants.length === 0
              }
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              {isPending ? "Creating..." : "Create Tenancy"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/admin/tenancies")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
