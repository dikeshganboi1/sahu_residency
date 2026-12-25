import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import type {
  RoomAvailabilityStatus,
  RoomFurnishingStatus,
} from "../types";

const AVAILABILITY_META: Record<
  RoomAvailabilityStatus,
  { label: string; className: string }
> = {
  available: {
    label: "Available",
    className: "bg-status-available text-white hover:bg-status-available/90",
  },
  available_soon: {
    label: "Available Soon",
    className: "bg-status-pending text-white hover:bg-status-pending/90",
  },
  reserved: {
    label: "Reserved",
    className: "bg-status-pending text-white hover:bg-status-pending/90",
  },
  occupied: {
    label: "Occupied",
    className: "bg-secondary text-secondary-foreground",
  },
  under_maintenance: {
    label: "Under Maintenance",
    className: "bg-status-overdue text-white hover:bg-status-overdue/90",
  },
  inactive: {
    label: "Inactive",
    className: "bg-muted text-muted-foreground",
  },
};

const FURNISHING_LABELS: Record<RoomFurnishingStatus, string> = {
  UNFURNISHED: "Unfurnished",
  SEMI_FURNISHED: "Semi-Furnished",
  FURNISHED: "Furnished",
};

export function formatFurnishingStatus(status: RoomFurnishingStatus): string {
  return FURNISHING_LABELS[status];
}

export function RoomAvailabilityBadge({
  status,
  className,
}: {
  status: RoomAvailabilityStatus;
  className?: string;
}) {
  const meta = AVAILABILITY_META[status];
  return (
    <Badge className={cn(meta.className, className)}>{meta.label}</Badge>
  );
}
