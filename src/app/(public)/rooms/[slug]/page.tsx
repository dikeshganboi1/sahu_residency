import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Phone,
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
import { formatPaiseToINR } from "@/lib/format";
import { RoomGallery } from "@/modules/rooms/components/room-gallery";
import {
  formatFurnishingStatus,
  RoomAvailabilityBadge,
} from "@/modules/rooms/components/room-status-badge";
import { getPublishedRoomBySlug } from "@/modules/rooms/public-queries";
import { getPublicSettings } from "@/modules/settings/public-queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const room = await getPublishedRoomBySlug(slug);

  if (!room) {
    return {
      title: `Room Not Found | ${siteConfig.name}`,
      description: `Requested room at ${siteConfig.name}, ${siteConfig.address.city}.`,
    };
  }

  return {
    title: `${room.title} (Room ${room.roomNumber}) | ${siteConfig.name}`,
    description: `${room.roomType} monthly rental at ${siteConfig.name}, ${siteConfig.address.line1}, ${siteConfig.address.city}.`,
  };
}

async function RoomDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [room, settings] = await Promise.all([
    getPublishedRoomBySlug(slug),
    getPublicSettings(),
  ]);

  if (!room) {
    notFound();
  }

  const whatsappMessage = encodeURIComponent(
    `Hello, I am interested in ${room.title} (Room ${room.roomNumber}) at ${settings.name}.`
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      <div>
        <Link
          href="/rooms"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Rooms
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Content */}
        <div className="space-y-8 lg:col-span-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <RoomAvailabilityBadge status={room.availabilityStatus} />
              <Badge variant="outline">Room {room.roomNumber}</Badge>
              <Badge variant="secondary">{room.roomType}</Badge>
            </div>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {room.title}
            </h1>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 text-accent" />
              {siteConfig.address.line1}, {siteConfig.address.city},{" "}
              {siteConfig.address.state}
            </p>
          </div>

          <RoomGallery images={room.images} roomTitle={room.title} />

          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="font-heading text-xl">
                Room Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {room.description}
              </p>

              <Separator />

              <dl className="grid gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                    Configuration
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {room.roomType}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                    Furnishing
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {formatFurnishingStatus(room.furnishingStatus)}
                  </dd>
                </div>
                {room.sizeSqFt !== null && (
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                      Room Size
                    </dt>
                    <dd className="mt-1 font-medium text-foreground">
                      {room.sizeSqFt} sq. ft.
                    </dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          {room.facilities.length > 0 && (
            <Card className="bg-card">
              <CardHeader>
                <CardTitle className="font-heading text-xl">
                  Facilities
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {room.facilities.map((facility) => (
                    <li
                      key={facility}
                      className="flex items-center gap-2 text-sm text-foreground"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-status-available" />
                      <span>{facility}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {room.rentalTerms !== null && (
            <Card className="bg-card">
              <CardHeader>
                <CardTitle className="font-heading text-xl">
                  Rental Terms
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {room.rentalTerms}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sticky Inquiry Action Card */}
        <div className="lg:col-span-4">
          <Card className="sticky top-24 bg-card">
            <CardHeader>
              <CardDescription>Monthly Rental Pricing</CardDescription>
              <CardTitle className="font-heading text-2xl font-bold text-foreground">
                {formatPaiseToINR(room.monthlyRentPaise)}
                <span className="text-sm font-normal text-muted-foreground">
                  {" "}
                  / month
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm">
                <span className="text-muted-foreground">Security Deposit</span>
                <span className="font-semibold text-foreground">
                  {formatPaiseToINR(room.securityDepositPaise)}
                </span>
              </div>

              <div className="space-y-2.5">
                <Link
                  href={`/contact?room=${encodeURIComponent(room.slug)}#visit`}
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "w-full bg-accent text-accent-foreground hover:bg-accent/90"
                  )}
                >
                  <Calendar className="h-4 w-4" />
                  Schedule a Visit
                </Link>
                <Link
                  href={`/contact?room=${encodeURIComponent(room.slug)}#inquiry`}
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "w-full"
                  )}
                >
                  <MessageSquare className="h-4 w-4" />
                  Send Inquiry
                </Link>
              </div>

              {(settings.phone || settings.whatsapp) && (
                <>
                  <Separator />
                  <div className="space-y-2.5">
                    {settings.phone && (
                      <a
                        href={`tel:${settings.phone}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "default" }),
                          "w-full"
                        )}
                      >
                        <Phone className="h-4 w-4" />
                        Call Owner
                      </a>
                    )}
                    {settings.whatsapp && (
                      <a
                        href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}?text=${whatsappMessage}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          buttonVariants({ variant: "outline", size: "default" }),
                          "w-full"
                        )}
                      >
                        <MessageSquare className="h-4 w-4" />
                        WhatsApp Inquiry
                      </a>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function RoomDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-6 py-10">
          <div className="h-6 w-32 rounded bg-secondary" />
          <div className="h-10 w-72 rounded bg-secondary" />
          <div className="aspect-[16/10] w-full rounded-xl border border-border bg-card" />
        </div>
      }
    >
      <RoomDetailContent params={params} />
    </Suspense>
  );
}
