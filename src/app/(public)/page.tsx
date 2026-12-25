import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  HelpCircle,
  Home,
  MapPin,
  MessageSquare,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { getPublishedRooms } from "@/modules/rooms/public-queries";
import { getPublicSettings } from "@/modules/settings/public-queries";

export const metadata: Metadata = {
  title: `${siteConfig.name} | Monthly Residential Rentals in Chandrapur`,
  description: `Owner-operated monthly residential rental accommodation at ${siteConfig.address.line1}, ${siteConfig.address.road}, ${siteConfig.address.city}, ${siteConfig.address.state}.`,
};

const overviewHighlights = [
  {
    icon: UserCheck,
    title: "Direct Owner Management",
    description:
      "Speak directly with the property owner for visits, tenancy terms, and ongoing support—without third-party brokers.",
  },
  {
    icon: Home,
    title: "Monthly Residential Stays",
    description:
      "Designed for steady, long-term monthly residential living rather than short-stay hotel bookings.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent Policies",
    description:
      "Clear monthly rental agreements, security deposit records, and structured offline rent receipts.",
  },
];

export default async function HomePage() {
  const [settings, rooms] = await Promise.all([
    getPublicSettings(),
    getPublishedRooms(),
  ]);
  const availableCount = rooms.filter(
    (r) => r.availabilityStatus === "available"
  ).length;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ApartmentComplex",
    name: settings.name,
    description: settings.businessType,
    address: {
      "@type": "PostalAddress",
      streetAddress: `${siteConfig.address.line1}, ${siteConfig.address.landmark1}, ${siteConfig.address.landmark2}, ${siteConfig.address.road}`,
      addressLocality: settings.city,
      addressRegion: settings.state,
      addressCountry: settings.country,
      ...(settings.pinCode ? { postalCode: settings.pinCode } : {}),
    },
    ...(settings.phone ? { telephone: settings.phone } : {}),
    ...(siteUrl ? { url: siteUrl } : {}),
  };

  return (
    <div className="space-y-16 py-10 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="secondary" className="font-medium text-foreground">
              <MapPin className="mr-1.5 h-3.5 w-3.5 text-accent" />
              {siteConfig.address.line1}, {siteConfig.address.city}
            </Badge>

            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              {settings.cms.heroHeadline ?? (
                <>
                  Monthly Residential Accommodation at{" "}
                  <span className="text-accent">{settings.name}</span>
                </>
              )}
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {settings.cms.heroSubheadline ??
                `An owner-operated residential rental property in ${settings.city}, ${settings.state}, situated near ${siteConfig.address.line1} off ${siteConfig.address.road}. Direct inquiries and scheduled in-person visits with no brokerage fees.`}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/contact#visit"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-accent text-accent-foreground hover:bg-accent/90"
                )}
              >
                <Calendar className="h-4 w-4" />
                Schedule a Visit
              </Link>
              <Link
                href="/contact"
                className={buttonVariants({ variant: "default", size: "lg" })}
              >
                <MessageSquare className="h-4 w-4" />
                Inquire Now
              </Link>
              <Link
                href="/rooms"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Explore Rooms
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Clean Architectural Placeholder Frame (No Fake Stock Photos) */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/70 p-6 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Building2 className="h-6 w-6" />
                </div>
                <p className="font-heading text-base font-semibold text-foreground">
                  {siteConfig.name}
                </p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                  Actual exterior and interior photographs will be published
                  here soon.
                </p>
                <Link
                  href="/gallery"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent underline-offset-4 hover:underline"
                >
                  View Gallery
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6">
        <Separator />
      </div>

      {/* Property Overview */}
      <section className="mx-auto max-w-6xl space-y-8 px-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Owner-Operated Residential Living
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {siteConfig.name} is a privately owned residential rental property—not
            a hotel, lodge, or listing marketplace. Every inquiry and property
            visit is coordinated directly with the owner.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {overviewHighlights.map((item) => (
            <Card key={item.title} className="bg-card">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary">
                  <item.icon className="h-5 w-5" />
                </div>
                <CardTitle className="font-heading text-lg">
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Accommodation Preview */}
      <section className="mx-auto max-w-6xl px-6">
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <Badge variant="outline" className="w-fit text-muted-foreground">
                Accommodation
              </Badge>
              <CardTitle className="font-heading text-2xl">
                Rooms &amp; Availability
              </CardTitle>
              <CardDescription className="max-w-xl text-sm">
                {rooms.length > 0
                  ? `${rooms.length} published unit${rooms.length === 1 ? "" : "s"} (${availableCount} currently available). Browse configurations, monthly rent, and facilities.`
                  : "Room availability and monthly pricing will be updated shortly. You can still submit a visit request or general inquiry to check upcoming availability directly with the owner."}
              </CardDescription>
            </div>
            <Link
              href="/rooms"
              className={cn(
                buttonVariants({ variant: "outline", size: "default" }),
                "shrink-0"
              )}
            >
              Go to Rooms
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardHeader>
        </Card>
      </section>

      {/* Location & Landmarks */}
      <section className="mx-auto max-w-6xl px-6">
        <Card className="bg-card">
          <CardHeader>
            <div className="flex items-center gap-2 text-accent">
              <MapPin className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Location &amp; Landmarks
              </span>
            </div>
            <CardTitle className="font-heading text-2xl">
              {siteConfig.address.line1}, {siteConfig.address.city}
            </CardTitle>
            <CardDescription>
              Confirmed property address and nearby reference landmarks.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3 text-sm">
              <p className="font-medium text-foreground">
                {siteConfig.address.full}
              </p>
              <ul className="space-y-1.5 text-muted-foreground">
                <li>
                  <span className="font-medium text-foreground">Area:</span>{" "}
                  {siteConfig.address.line1}
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    Landmarks:
                  </span>{" "}
                  {siteConfig.address.landmark1},{" "}
                  {siteConfig.address.landmark2}
                </li>
                <li>
                  <span className="font-medium text-foreground">Road:</span>{" "}
                  {siteConfig.address.road}
                </li>
                <li>
                  <span className="font-medium text-foreground">City:</span>{" "}
                  {siteConfig.address.city}, {siteConfig.address.state},{" "}
                  {siteConfig.address.country}
                </li>
              </ul>
            </div>
            <div className="flex flex-col justify-between rounded-xl border border-border bg-background p-5">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Interested in seeing the property in person? Request a visit
                slot and receive confirmation directly from the owner.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/contact#visit"
                  className={cn(
                    buttonVariants({ size: "default" }),
                    "bg-accent text-accent-foreground hover:bg-accent/90"
                  )}
                >
                  Schedule a Visit
                </Link>
                <Link
                  href="/contact"
                  className={buttonVariants({ variant: "outline" })}
                >
                  Location &amp; Contact
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* FAQ Preview & Contact Strip */}
      <section className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-primary p-8 text-primary-foreground sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-primary-foreground/80">
              <HelpCircle className="h-4 w-4" />
              Questions &amp; Inquiries
            </div>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Have questions about monthly stays?
            </h2>
            <p className="max-w-xl text-sm text-primary-foreground/80">
              Review our FAQ section or send a direct inquiry to the owner of{" "}
              {siteConfig.name}.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/faq"
              className={cn(
                buttonVariants({ variant: "secondary", size: "lg" })
              )}
            >
              Read FAQs
            </Link>
            <Link
              href="/contact"
              className={cn(
                buttonVariants({ size: "lg" }),
                "bg-accent text-accent-foreground hover:bg-accent/90"
              )}
            >
              Contact Owner
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
