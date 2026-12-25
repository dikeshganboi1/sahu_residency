import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Calendar, CheckCircle2, MapPin, Shield } from "lucide-react";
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
import { getPublicSettings } from "@/modules/settings/public-queries";

export const metadata: Metadata = {
  title: `About | ${siteConfig.name} — Chandrapur`,
  description: `Learn about ${siteConfig.name}, an owner-operated monthly residential rental property at ${siteConfig.address.line1}, ${siteConfig.address.road}, ${siteConfig.address.city}.`,
};

const suitableFor = [
  {
    title: "Working Professionals",
    description:
      "Quiet, dependable monthly residential accommodation with straightforward owner communication.",
  },
  {
    title: "Students & Trainees",
    description:
      "Located in the New Medical College Area along By Pass Road, suitable for focused study and daily commutes.",
  },
  {
    title: "Individuals & Families",
    description:
      "Monthly residential stays available subject to house policies, identity verification, and tenancy agreement.",
  },
];

const managementPrinciples = [
  "Direct coordination with the property owner—no third-party brokers or listing middlemen.",
  "Structured monthly tenancy records and offline payment receipts.",
  "In-person property visits scheduled by request and confirmed by the owner.",
  "Transparent house rules and deposit terms shared prior to move-in.",
];

export default async function AboutPage() {
  const settings = await getPublicSettings();

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-6 py-12">
      <section className="space-y-4">
        <Badge variant="secondary">About the Property</Badge>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          About {siteConfig.name}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
          {settings.cms.aboutSummary ??
            `${settings.name} is an ${settings.businessType.toLowerCase()} located at ${settings.addressFull}. Our focus is simple: well-kept residential living with clear, direct communication between tenant and owner.`}
        </p>
      </section>

      <Separator />

      <section className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            Who It Is Suitable For
          </h2>
          <p className="text-sm text-muted-foreground">
            Monthly residential accommodation subject to standard rental
            policies and owner approval.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {suitableFor.map((item) => (
            <Card key={item.title} className="bg-card">
              <CardHeader>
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

      <section className="grid gap-6 md:grid-cols-2">
        <Card className="bg-card">
          <CardHeader>
            <div className="mb-1 flex items-center gap-2 text-accent">
              <Shield className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Direct Owner-Managed Living
              </span>
            </div>
            <CardTitle className="font-heading text-xl">
              How {siteConfig.name} Operates
            </CardTitle>
            <CardDescription>
              Clear expectations from your first visit onward.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {managementPrinciples.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm text-muted-foreground"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-available" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader>
            <div className="mb-1 flex items-center gap-2 text-accent">
              <MapPin className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Location
              </span>
            </div>
            <CardTitle className="font-heading text-xl">
              Chandrapur Address
            </CardTitle>
            <CardDescription>
              {siteConfig.address.line1}, {siteConfig.address.road}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-start gap-3 rounded-lg border border-border bg-background p-4 text-sm">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p className="leading-relaxed text-muted-foreground">
                {settings.addressFull}
                {settings.pinCode ? ` - ${settings.pinCode}` : ""}
              </p>
            </div>
            {settings.cms.rentalPolicies && (
              <div className="rounded-lg border border-border bg-background p-4 text-xs leading-relaxed text-muted-foreground">
                <p className="mb-1 font-semibold text-foreground">
                  Rental Policies
                </p>
                <p className="whitespace-pre-line">
                  {settings.cms.rentalPolicies}
                </p>
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <Link
                href="/contact#visit"
                className={cn(
                  buttonVariants({ size: "default" }),
                  "bg-accent text-accent-foreground hover:bg-accent/90"
                )}
              >
                <Calendar className="h-4 w-4" />
                Schedule a Visit
              </Link>
              <Link
                href="/contact"
                className={buttonVariants({ variant: "outline" })}
              >
                Contact Owner
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
