"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Download } from "lucide-react";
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
import { updateSettingsAction } from "../admin-actions";
import type { AdminSettingsData } from "../admin-queries";

export function AdminSettingsForm({
  settings,
}: {
  settings: AdminSettingsData;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(settings.propertyProfile.name);
  const [addressFull, setAddressFull] = useState(
    settings.propertyProfile.addressFull
  );
  const [pinCode, setPinCode] = useState(
    settings.propertyProfile.pinCode ?? ""
  );
  const [phone, setPhone] = useState(settings.contact.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(settings.contact.whatsapp ?? "");
  const [email, setEmail] = useState(settings.contact.email ?? "");
  const [mapCoordinates, setMapCoordinates] = useState(
    settings.contact.mapCoordinates ?? ""
  );
  const [googleMapsEmbedUrl, setGoogleMapsEmbedUrl] = useState(
    settings.contact.googleMapsEmbedUrl ?? ""
  );
  const [defaultRentDueDay, setDefaultRentDueDay] = useState(
    String(settings.billingDefaults.defaultRentDueDay)
  );
  const [receiptPrefix, setReceiptPrefix] = useState(
    settings.billingDefaults.receiptPrefix
  );
  const [expenseCategoriesText, setExpenseCategoriesText] = useState(
    settings.expenseCategories.join(", ")
  );

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const expenseCategories = expenseCategoriesText
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);

    startTransition(async () => {
      const res = await updateSettingsAction({
        name,
        addressFull,
        pinCode: pinCode.trim() || null,
        phone: phone.trim() || null,
        whatsapp: whatsapp.trim() || null,
        email: email.trim() || null,
        mapCoordinates: mapCoordinates.trim() || null,
        googleMapsEmbedUrl: googleMapsEmbedUrl.trim() || null,
        defaultRentDueDay: Number(defaultRentDueDay),
        receiptPrefix,
        expenseCategories,
      });

      if (!res.ok) {
        setError(res.error ?? "Failed to update settings.");
        return;
      }

      setSuccess("Business settings saved.");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            Property Profile &amp; Location
          </CardTitle>
          <CardDescription>
            Confirmed address and optional PIN code / map coordinates.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prop-name">Property Name *</Label>
              <Input
                id="prop-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prop-pin">PIN Code (Optional)</Label>
              <Input
                id="prop-pin"
                placeholder="Leave blank if unconfirmed"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prop-address">Full Address *</Label>
            <Textarea
              id="prop-address"
              rows={2}
              required
              value={addressFull}
              onChange={(e) => setAddressFull(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="map-coords">Map Coordinates (Optional)</Label>
              <Input
                id="map-coords"
                placeholder="e.g., 19.9615, 79.2961"
                value={mapCoordinates}
                onChange={(e) => setMapCoordinates(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="map-embed">
                Google Maps Embed URL (Optional)
              </Label>
              <Input
                id="map-embed"
                type="url"
                placeholder="https://www.google.com/maps/embed?..."
                value={googleMapsEmbedUrl}
                onChange={(e) => setGoogleMapsEmbedUrl(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            Owner Contact Channels
          </CardTitle>
          <CardDescription>
            Leave blank to keep unconfirmed contact channels hidden on the
            public website.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="contact-phone">Phone Number</Label>
            <Input
              id="contact-phone"
              type="tel"
              placeholder="Optional"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-whatsapp">WhatsApp Number</Label>
            <Input
              id="contact-whatsapp"
              type="tel"
              placeholder="Optional"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-email">Email</Label>
            <Input
              id="contact-email"
              type="email"
              placeholder="Optional"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            Billing &amp; Expense Defaults
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="due-day">Default Rent Due Day (1–28)</Label>
              <Input
                id="due-day"
                type="number"
                min={1}
                max={28}
                required
                value={defaultRentDueDay}
                onChange={(e) => setDefaultRentDueDay(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="receipt-prefix">Receipt Prefix</Label>
              <Input
                id="receipt-prefix"
                required
                value={receiptPrefix}
                onChange={(e) => setReceiptPrefix(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-cats">
              Expense Categories (comma-separated)
            </Label>
            <Input
              id="expense-cats"
              required
              value={expenseCategoriesText}
              onChange={(e) => setExpenseCategoriesText(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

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

      <Button
        type="submit"
        disabled={isPending}
        className="bg-accent text-accent-foreground hover:bg-accent/90"
      >
        {isPending ? "Saving..." : "Save Settings"}
      </Button>

      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            Data Backup (MongoDB Atlas M0)
          </CardTitle>
          <CardDescription>
            Download a full JSON snapshot of all property, tenancy, billing,
            deposit, expense, inquiry, and audit collections (excluding password
            hashes).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <a
            href="/api/admin/backup/export"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-secondary"
          >
            <Download className="h-4 w-4 text-accent" />
            Download Full Data Backup (JSON)
          </a>
        </CardContent>
      </Card>
    </form>
  );
}
