"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  FileText,
  Trash2,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatPaiseToINR } from "@/lib/format";
import {
  createTenantAction,
  deleteTenantDocumentAction,
  updateTenantAction,
  uploadTenantDocumentAction,
} from "../admin-actions";
import type { AdminTenant } from "../types";

export function AdminTenantForm({ tenant }: { tenant?: AdminTenant }) {
  const router = useRouter();
  const isEdit = Boolean(tenant);
  const [isPending, startTransition] = useTransition();

  const [fullName, setFullName] = useState(tenant?.fullName ?? "");
  const [phone, setPhone] = useState(tenant?.phone ?? "");
  const [email, setEmail] = useState(tenant?.email ?? "");
  const [permanentAddress, setPermanentAddress] = useState(
    tenant?.permanentAddress ?? ""
  );
  const [emergencyContact, setEmergencyContact] = useState(
    tenant?.emergencyContact ?? ""
  );
  const [notes, setNotes] = useState(tenant?.notes ?? "");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [docLabel, setDocLabel] = useState("");
  const [docError, setDocError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const payload = {
      fullName,
      phone,
      email: email.trim() || null,
      permanentAddress: permanentAddress.trim() || null,
      emergencyContact: emergencyContact.trim() || null,
      notes: notes.trim() || null,
    };

    startTransition(async () => {
      if (isEdit && tenant) {
        const res = await updateTenantAction(tenant.id, payload);
        if (!res.ok) {
          setError(res.error ?? "Failed to update tenant.");
          return;
        }
        setSuccess("Tenant updated successfully.");
        router.refresh();
      } else {
        const res = await createTenantAction(payload);
        if (!res.ok || !res.data) {
          setError(res.error ?? "Failed to create tenant.");
          return;
        }
        router.push(`/admin/tenants/${res.data.id}`);
        router.refresh();
      }
    });
  }

  function handleDocumentUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tenant) return;
    setDocError(null);
    const formData = new FormData(event.currentTarget);
    const file = formData.get("file");
    if (file instanceof File && file.size > 4 * 1024 * 1024) {
      setDocError("Document must be 4 MB or smaller for upload.");
      return;
    }
    const formEl = event.currentTarget;

    startTransition(async () => {
      const res = await uploadTenantDocumentAction(tenant.id, formData);
      if (!res.ok) {
        setDocError(res.error ?? "Failed to upload document.");
        return;
      }
      setDocLabel("");
      formEl.reset();
      router.refresh();
    });
  }

  function handleDocumentDelete(storageKey: string) {
    if (!tenant) return;
    setDocError(null);
    startTransition(async () => {
      const res = await deleteTenantDocumentAction(tenant.id, storageKey);
      if (!res.ok) {
        setDocError(res.error ?? "Failed to delete document.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            {isEdit ? tenant?.fullName : "New Tenant"}
          </CardTitle>
          <CardDescription>
            Private owner-only tenant contact and verification details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Full Name *</Label>
                <Input
                  id="fullName"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email (Optional)</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="permanentAddress">
                  Permanent Address (Optional)
                </Label>
                <Textarea
                  id="permanentAddress"
                  rows={2}
                  value={permanentAddress}
                  onChange={(e) => setPermanentAddress(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="emergencyContact">
                  Emergency Contact (Optional)
                </Label>
                <Textarea
                  id="emergencyContact"
                  rows={2}
                  placeholder="Name, relation, and phone number"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes">Owner Notes (Optional)</Label>
              <Textarea
                id="notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {error && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}

            {success && (
              <p className="flex items-center gap-2 rounded-lg border border-status-available/30 bg-status-available/10 px-3 py-2 text-xs text-foreground">
                <CheckCircle2 className="h-4 w-4 text-status-available" />
                {success}
              </p>
            )}

            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={isPending}
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                {isPending
                  ? "Saving..."
                  : isEdit
                    ? "Save Tenant"
                    : "Create Tenant"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/admin/tenants")}
              >
                Back to Tenants
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {isEdit && tenant && (
        <>
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="font-heading text-xl">
                Private ID &amp; Verification Documents
              </CardTitle>
              <CardDescription>
                Stored in private S3/R2 storage (PDF, JPEG, PNG, WebP, max 4
                MB). Accessed only via short-lived signed URLs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <form
                onSubmit={handleDocumentUpload}
                className="grid gap-3 sm:grid-cols-3 sm:items-end"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="doc-label">Document Label *</Label>
                  <Input
                    id="doc-label"
                    name="label"
                    required
                    placeholder="e.g., Aadhaar Card, College ID"
                    value={docLabel}
                    onChange={(e) => setDocLabel(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-file">File *</Label>
                  <Input
                    id="doc-file"
                    name="file"
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    required
                  />
                </div>
                <Button type="submit" disabled={isPending}>
                  <Upload className="h-4 w-4" />
                  Upload Document
                </Button>
              </form>

              {docError && (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {docError}
                </p>
              )}

              {tenant.documents.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No private documents uploaded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {tenant.documents.map((doc) => (
                    <div
                      key={doc.storageKey}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 text-accent" />
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {doc.label}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Uploaded{" "}
                            {new Date(doc.uploadedAt).toLocaleDateString(
                              "en-IN"
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={`/api/admin/documents/download?key=${encodeURIComponent(
                            doc.storageKey
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-medium hover:bg-secondary"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </a>
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon-xs"
                          disabled={isPending}
                          onClick={() => handleDocumentDelete(doc.storageKey)}
                          aria-label={`Delete ${doc.label}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="font-heading text-xl">
                Tenancy History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {tenant.tenancies.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No tenancies linked to this tenant yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {tenant.tenancies.map((t) => (
                    <Link
                      key={t.id}
                      href={`/admin/tenancies/${t.id}`}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-background p-3.5 transition-colors hover:border-accent sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">
                            Room {t.roomNumber} — {t.roomTitle}
                          </span>
                          <Badge variant="outline" className="capitalize">
                            {t.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Start:{" "}
                          {new Date(t.startDate).toLocaleDateString("en-IN")}
                          {t.actualMoveOutDate
                            ? ` • Moved Out: ${new Date(
                                t.actualMoveOutDate
                              ).toLocaleDateString("en-IN")}`
                            : ""}
                        </p>
                      </div>
                      <span className="font-heading text-sm font-semibold text-foreground">
                        {formatPaiseToINR(t.agreedRentPaise)} / mo
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
