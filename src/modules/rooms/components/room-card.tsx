import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatPaiseToINR } from "@/lib/format";
import type { PublicRoom } from "../types";
import {
  formatFurnishingStatus,
  RoomAvailabilityBadge,
} from "./room-status-badge";

export function RoomCard({ room }: { room: PublicRoom }) {
  const sortedImages = [...room.images].sort((a, b) => a.order - b.order);
  const coverImage = sortedImages[0] ?? null;
  const topFacilities = room.facilities.slice(0, 3);
  const extraFacilitiesCount = Math.max(0, room.facilities.length - 3);

  return (
    <Card className="flex flex-col overflow-hidden bg-card">
      <div className="relative aspect-[16/10] w-full border-b border-border bg-secondary/40">
        {coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverImage.url}
            alt={coverImage.alt}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <Building2 className="h-8 w-8" />
            <span className="text-xs">Photo pending</span>
          </div>
        )}
        <div className="absolute top-3 right-3">
          <RoomAvailabilityBadge status={room.availabilityStatus} />
        </div>
      </div>

      <CardHeader className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>Room {room.roomNumber}</span>
          <span>{room.roomType}</span>
        </div>
        <CardTitle className="font-heading text-lg">{room.title}</CardTitle>
      </CardHeader>

      <CardContent className="flex-1 space-y-4">
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Monthly Rent
            </p>
            <p className="font-heading text-base font-semibold text-foreground">
              {formatPaiseToINR(room.monthlyRentPaise)}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Deposit
            </p>
            <p className="font-heading text-base font-semibold text-foreground">
              {formatPaiseToINR(room.securityDepositPaise)}
            </p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Furnishing:{" "}
          <span className="font-medium text-foreground">
            {formatFurnishingStatus(room.furnishingStatus)}
          </span>
        </p>

        {topFacilities.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {topFacilities.map((facility) => (
              <Badge key={facility} variant="outline" className="text-xs font-normal">
                {facility}
              </Badge>
            ))}
            {extraFacilitiesCount > 0 && (
              <Badge variant="secondary" className="text-xs font-normal">
                +{extraFacilitiesCount} more
              </Badge>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter className="border-t border-border pt-4">
        <Link
          href={`/rooms/${room.slug}`}
          className={cn(
            buttonVariants({ variant: "default", size: "default" }),
            "w-full"
          )}
        >
          View Details
          <ArrowRight className="h-4 w-4" />
        </Link>
      </CardFooter>
    </Card>
  );
}
