"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { PublicRoomImage } from "../types";

export function RoomGallery({
  images,
  roomTitle,
}: {
  images: PublicRoomImage[];
  roomTitle: string;
}) {
  const sortedImages = [...images].sort((a, b) => a.order - b.order);
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (sortedImages.length === 0) {
    return (
      <div className="flex aspect-[16/10] w-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-8 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
          <Building2 className="h-6 w-6" />
        </div>
        <p className="font-heading text-base font-semibold text-foreground">
          {roomTitle}
        </p>
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">
          Photographs for this unit will be published by the owner soon.
        </p>
      </div>
    );
  }

  const activeImage = sortedImages[selectedIndex] ?? sortedImages[0];

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="aspect-[16/10] w-full bg-secondary/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeImage.url}
            alt={activeImage.alt}
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {sortedImages.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {sortedImages.map((image, index) => (
            <button
              key={`${image.url}-${image.order}`}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`View image ${index + 1} of ${roomTitle}`}
              className={cn(
                "overflow-hidden rounded-lg border bg-card transition-all",
                index === selectedIndex
                  ? "border-accent ring-2 ring-accent/30"
                  : "border-border opacity-75 hover:opacity-100"
              )}
            >
              <div className="aspect-[4/3] w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  alt={image.alt}
                  className="h-full w-full object-cover"
                />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
