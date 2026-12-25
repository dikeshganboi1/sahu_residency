import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Calendar, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { RoomFilters } from "@/modules/rooms/components/room-filters";
import { getPublishedRooms } from "@/modules/rooms/public-queries";

export const metadata: Metadata = {
  title: `Rooms & Availability | ${siteConfig.name} — Chandrapur`,
  description: `Explore monthly residential rental rooms at ${siteConfig.name}, ${siteConfig.address.line1}, ${siteConfig.address.road}, ${siteConfig.address.city}.`,
};

export default async function RoomsPage() {
  const rooms = await getPublishedRooms();

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-6 py-12">
      <section className="space-y-3">
        <Badge variant="secondary">Accommodation</Badge>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Rooms &amp; Availability
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Monthly residential rental units at {siteConfig.name},{" "}
          {siteConfig.address.line1}, {siteConfig.address.city}.
        </p>
      </section>

      <Separator />

      {rooms.length === 0 ? (
        <Card className="border-dashed bg-card">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary">
              <Building2 className="h-6 w-6" />
            </div>
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Room availability and pricing will be updated shortly
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              We only publish verified room configurations, monthly rent, and
              availability directly from the owner. Send an inquiry or schedule
              a visit to check upcoming units.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/contact"
                className={buttonVariants({ variant: "default", size: "lg" })}
              >
                <MessageSquare className="h-4 w-4" />
                Inquire Now
              </Link>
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
            </div>
          </CardContent>
        </Card>
      ) : (
        <RoomFilters rooms={rooms} />
      )}
    </div>
  );
}
