import { Suspense } from "react";
import type { Metadata } from "next";
import { Info, Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { siteConfig } from "@/config/site";
import { getPublicSettings } from "@/modules/settings/public-queries";
import { ContactForms } from "./contact-forms";

export const metadata: Metadata = {
  title: `Contact & Location | ${siteConfig.name} — Chandrapur`,
  description: `Contact ${siteConfig.name} or request a property visit at ${siteConfig.address.full}.`,
};

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const hasDirectContact = Boolean(
    settings.phone || settings.whatsapp || settings.email
  );

  const mapEmbedSrc =
    settings.googleMapsEmbedUrl ||
    (settings.mapCoordinates
      ? `https://maps.google.com/maps?q=${encodeURIComponent(
          settings.mapCoordinates
        )}&z=16&output=embed`
      : null);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-6 py-12">
      <section className="space-y-3">
        <Badge variant="secondary">Contact &amp; Location</Badge>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Contact {siteConfig.name}
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Reach out directly with a general inquiry or request an in-person
          visit at our Chandrapur property.
        </p>
      </section>

      <Separator />

      {/* Address & Conditional Direct Contact / Map */}
      <section className="grid gap-6 md:grid-cols-2">
        <Card className="bg-card">
          <CardHeader>
            <div className="flex items-center gap-2 text-accent">
              <MapPin className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Property Address
              </span>
            </div>
            <CardTitle className="font-heading text-xl">
              {settings.name}
            </CardTitle>
            <CardDescription>
              {settings.city}, {settings.state}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="font-medium leading-relaxed text-foreground">
              {settings.addressFull}
              {settings.pinCode ? ` - ${settings.pinCode}` : ""}
            </p>
            <ul className="space-y-1.5 text-muted-foreground">
              <li>
                <span className="font-medium text-foreground">Area:</span>{" "}
                {siteConfig.address.line1}
              </li>
              <li>
                <span className="font-medium text-foreground">Landmarks:</span>{" "}
                {siteConfig.address.landmark1}, {siteConfig.address.landmark2}
              </li>
              <li>
                <span className="font-medium text-foreground">Road:</span>{" "}
                {siteConfig.address.road}
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="font-heading text-xl">
              Direct Contact &amp; Map
            </CardTitle>
            <CardDescription>
              Owner contact channels and map coordinates.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {hasDirectContact ? (
              <ul className="space-y-2.5 text-muted-foreground">
                {settings.phone && (
                  <li className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-accent" />
                    <a
                      href={`tel:${settings.phone}`}
                      className="font-medium text-foreground hover:underline"
                    >
                      {settings.phone}
                    </a>
                  </li>
                )}
                {settings.whatsapp && (
                  <li className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-accent" />
                    <a
                      href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-foreground hover:underline"
                    >
                      WhatsApp: {settings.whatsapp}
                    </a>
                  </li>
                )}
                {settings.email && (
                  <li className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-accent" />
                    <a
                      href={`mailto:${settings.email}`}
                      className="font-medium text-foreground hover:underline"
                    >
                      {settings.email}
                    </a>
                  </li>
                )}
              </ul>
            ) : (
              <div className="flex items-start gap-2.5 rounded-lg border border-border bg-background p-3.5 text-muted-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <p>
                  Direct phone and WhatsApp contact details are currently being
                  updated. Please use the inquiry or visit request forms below
                  to contact the owner.
                </p>
              </div>
            )}

            {mapEmbedSrc ? (
              <div className="overflow-hidden rounded-lg border border-border">
                <iframe
                  title={`${settings.name} Map`}
                  src={mapEmbedSrc}
                  className="h-48 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Exact map coordinates will be embedded once confirmed by the
                owner. Reference landmarks: {siteConfig.address.landmark1} and{" "}
                {siteConfig.address.landmark2}, {siteConfig.address.road}.
              </p>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Inquiry & Visit Forms */}
      <section className="space-y-4">
        <Suspense
          fallback={
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="h-96 rounded-xl border border-border bg-card" />
              <div className="h-96 rounded-xl border border-border bg-card" />
            </div>
          }
        >
          <ContactForms />
        </Suspense>
      </section>
    </div>
  );
}
