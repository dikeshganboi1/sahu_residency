"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, ImageOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { PublicGalleryPhoto } from "@/modules/settings/public-queries";

export const GALLERY_CATEGORIES = [
  "All",
  "Exterior",
  "Rooms",
  "Bathrooms",
  "Kitchen",
  "Common Areas",
  "Parking",
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export interface GalleryPhoto {
  id: string;
  category: Exclude<GalleryCategory, "All">;
  url: string;
  alt: string;
  caption?: string;
}

export function GalleryView({
  photos = [],
}: {
  photos?: PublicGalleryPhoto[];
}) {
  const [selectedCategory, setSelectedCategory] =
    useState<GalleryCategory>("All");

  const filteredPhotos =
    selectedCategory === "All"
      ? photos
      : photos.filter((photo) => photo.category === selectedCategory);

  return (
    <div className="space-y-8">
      <div
        role="tablist"
        aria-label="Photo categories"
        className="flex flex-wrap gap-2"
      >
        {GALLERY_CATEGORIES.map((category) => {
          const isSelected = selectedCategory === category;
          return (
            <Button
              key={category}
              type="button"
              role="tab"
              aria-selected={isSelected}
              variant={isSelected ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(category)}
              className={cn(
                isSelected && "bg-primary text-primary-foreground"
              )}
            >
              {category}
            </Button>
          );
        })}
      </div>

      {filteredPhotos.length === 0 ? (
        <Card className="border-dashed bg-card">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
              <ImageOff className="h-6 w-6" />
            </div>
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Actual property photographs will be published here soon
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              {selectedCategory === "All"
                ? "We do not use stock or placeholder photos. Real photographs of Sahu Residency will be added shortly."
                : `No photographs have been published under "${selectedCategory}" yet.`}
            </p>
            <Link
              href="/contact#visit"
              className={cn(
                buttonVariants({ size: "default" }),
                "mt-6 bg-accent text-accent-foreground hover:bg-accent/90"
              )}
            >
              <Calendar className="h-4 w-4" />
              Schedule an In-Person Visit
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPhotos.map((photo) => (
            <Card key={photo.id} className="overflow-hidden bg-card">
              <div className="relative aspect-[4/3] bg-secondary/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={photo.alt}
                  className="h-full w-full object-cover"
                />
                <Badge className="absolute top-2.5 left-2.5">
                  {photo.category}
                </Badge>
              </div>
              {photo.caption && (
                <CardContent className="p-3 text-xs text-muted-foreground">
                  {photo.caption}
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
