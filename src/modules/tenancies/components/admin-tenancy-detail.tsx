"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Download,
  FileText,
  LogOut,
  Upload,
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
  DialogTrigger,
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
import { formatPaiseToINR } from "@/lib/format";
import {
  moveOutTenancyAction,
  renewTenancyAction,
  uploadTenancyAgreementAction,
} from "../admin-actions";
import type { AdminTenancy } from "../types";

export function AdminTenancyDetail({ tenancy }: { tenancy: AdminTenancy }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [renewOpen, setRenewOpen] = useState(false);
  const [renewEndDate, setRenewEndDate] = useState(
    tenancy.expectedEndDate ? tenancy.expectedEndDate.slice(0, 10) : ""
  );
  const [renewRentRupees, setRenewRentRupees] = useState(
    String(tenancy.agreedRentPaise / 100)
  );
  const [renewNotes, setRenewNotes] = useState(tenancy.agreement.notes ?? "");
  const [renewError, setRenewError] = useState<string | null>(null);

  const [moveOutOpen, setMoveOutOpen] = useState(false);
  const [moveOutDate, setMoveOutDate] = useState("");
  const [postMoveOutStatus, setPostMoveOutStatus] = useState<
    "available" | "under_maintenance"
  >("available");
  const [moveOutError, setMoveOutError] = useState<string | null>(null);

  const [agreementError, setAgreementError] = useState<string | null>(null);

  function handleRenew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRenewError(null);
    startTransition(async () => {
      const res = await renewTenancyAction(tenancy.id, {
        expectedEndDate: renewEndDate,
        agreedRentRupees: Number(renewRentRupees),
        agreementNotes: renewNotes.trim() || null,
      });
      if (!res.ok) {
        setRenewError(res.error ?? "Failed to renew tenancy.");
        return;
      }
      setRenewOpen(false);
      router.refresh();
    });
  }

  function handleMoveOut(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMoveOutError(null);
    startTransition(async () => {
      const res = await moveOutTenancyAction(tenancy.id, {
        actualMoveOutDate: moveOutDate,
        postMoveOutRoomStatus: postMoveOutStatus,
      });
      if (!res.ok) {
        setMoveOutError(res.error ?? "Failed to complete move-out.");
        return;
      }
      setMoveOutOpen(false);
      router.refresh();
    });
  }

  function handleAgreementUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAgreementError(null);
    const formData = new FormData(event.currentTarget);
    const file = formData.get("file");
    if (file instanceof File && file.size > 4 * 1024 * 1024) {
      setAgreementError("Agreement file must be 4 MB or smaller for upload.");
      return;
    }
    const formEl = event.currentTarget;

    startTransition(async () => {
      const res = await uploadTenancyAgreementAction(tenancy.id, formData);
      if (!res.ok) {
        setAgreementError(res.error ?? "Failed to upload agreement.");
        return;
      }
      formEl.reset();
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <Card className="bg-card">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="capitalize">
                {tenancy.status}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Due Day: {tenancy.rentDueDay} of each month
              </span>
            </div>
            <CardTitle className="font-heading text-2xl">
              Room {tenancy.roomNumber} — {tenancy.tenantName}
            </CardTitle>
            <CardDescription>
              <Link
                href={`/admin/tenants/${tenancy.tenantId}`}
                className="text-accent hover:underline"
              >
                View Tenant Profile
              </Link>{" "}
              &bull;{" "}
              <Link
                href={`/admin/rooms/${tenancy.roomId}/edit`}
                className="text-accent hover:underline"
              >
                View Room
              </Link>
            </CardDescription>
          </div>

          {tenancy.status !== "ended" && (
            <div className="flex flex-wrap gap-2">
              <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
                <DialogTrigger
                  render={
                    <Button type="button" variant="outline">
                      <CalendarClock className="h-4 w-4" />
                      Renew / Extend
                    </Button>
                  }
                />
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className="font-heading">
                      Renew or Extend Tenancy
                    </DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleRenew} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="renew-end">New Expected End Date *</Label>
                      <Input
                        id="renew-end"
                        type="date"
                        required
                        value={renewEndDate}
                        onChange={(e) => setRenewEndDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="renew-rent">
                        Agreed Monthly Rent (INR)
                      </Label>
                      <Input
                        id="renew-rent"
                        type="number"
                        min={0}
                        required
                        value={renewRentRupees}
                        onChange={(e) => setRenewRentRupees(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="renew-notes">Agreement Notes</Label>
                      <Textarea
                        id="renew-notes"
                        rows={3}
                        value={renewNotes}
                        onChange={(e) => setRenewNotes(e.target.value)}
                      />
                    </div>
                    {renewError && (
                      <p className="text-xs text-destructive">{renewError}</p>
                    )}
                    <Button type="submit" disabled={isPending} className="w-full">
                      {isPending ? "Saving..." : "Save Renewal"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>

              <Dialog open={moveOutOpen} onOpenChange={setMoveOutOpen}>
                <DialogTrigger
                  render={
                    <Button type="button" variant="destructive">
                      <LogOut className="h-4 w-4" />
                      Record Move-Out
                    </Button>
                  }
                />
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className="font-heading">
                      Record Tenant Move-Out
                    </DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleMoveOut} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="moveout-date">
                        Actual Move-Out Date *
                      </Label>
                      <Input
                        id="moveout-date"
                        type="date"
                        required
                        value={moveOutDate}
                        onChange={(e) => setMoveOutDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Post-Move-Out Room Status *</Label>
                      <Select
                        value={postMoveOutStatus}
                        onValueChange={(val) => {
                          if (val) {
                            setPostMoveOutStatus(
                              val as "available" | "under_maintenance"
                            );
                          }
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="available">Available</SelectItem>
                          <SelectItem value="under_maintenance">
                            Under Maintenance
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {moveOutError && (
                      <p className="text-xs text-destructive">{moveOutError}</p>
                    )}
                    <Button
                      type="submit"
                      variant="destructive"
                      disabled={isPending}
                      className="w-full"
                    >
                      {isPending ? "Processing..." : "Confirm Move-Out"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-muted-foreground">Agreed Rent</p>
            <p className="font-heading text-lg font-semibold">
              {formatPaiseToINR(tenancy.agreedRentPaise)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-muted-foreground">Agreed Deposit</p>
            <p className="font-heading text-lg font-semibold">
              {formatPaiseToINR(tenancy.agreedDepositPaise)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-muted-foreground">Start Date</p>
            <p className="font-medium">
              {new Date(tenancy.startDate).toLocaleDateString("en-IN")}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-muted-foreground">
              {tenancy.actualMoveOutDate ? "Move-Out Date" : "Expected End"}
            </p>
            <p className="font-medium">
              {tenancy.actualMoveOutDate
                ? new Date(tenancy.actualMoveOutDate).toLocaleDateString(
                    "en-IN"
                  )
                : tenancy.expectedEndDate
                  ? new Date(tenancy.expectedEndDate).toLocaleDateString(
                      "en-IN"
                    )
                  : "Open-ended"}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            Rental Agreement Document
          </CardTitle>
          <CardDescription>
            Private S3/R2 storage (PDF, JPEG, PNG, WebP, max 5 MB).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {tenancy.agreement.storageKey && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-background p-3">
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-accent" />
                <div>
                  <p className="text-sm font-medium">Signed Rental Agreement</p>
                  {tenancy.agreement.signedAt && (
                    <p className="text-xs text-muted-foreground">
                      Signed:{" "}
                      {new Date(tenancy.agreement.signedAt).toLocaleDateString(
                        "en-IN"
                      )}
                    </p>
                  )}
                </div>
              </div>
              <a
                href={`/api/admin/documents/download?key=${encodeURIComponent(
                  tenancy.agreement.storageKey
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium hover:bg-secondary"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            </div>
          )}

          <form
            onSubmit={handleAgreementUpload}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="agreement-file">
                {tenancy.agreement.storageKey
                  ? "Replace Agreement File"
                  : "Upload Agreement File"}
              </Label>
              <Input
                id="agreement-file"
                name="file"
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                required
              />
            </div>
            <Button type="submit" disabled={isPending}>
              <Upload className="h-4 w-4" />
              Upload Agreement
            </Button>
          </form>

          {agreementError && (
            <p className="text-xs text-destructive">{agreementError}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
