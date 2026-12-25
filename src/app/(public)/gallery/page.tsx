import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { siteConfig } from "@/config/site";
import { getPublicSettings } from "@/modules/settings/public-queries";
import { GalleryView } from "./gallery-view";

export const metadata: Metadata = {
  title: `Gallery | ${siteConfig.name} — Chandrapur`,
  description: `Property photo gallery for ${siteConfig.name} at ${siteConfig.address.line1}, ${siteConfig.address.road}, ${siteConfig.address.city}.`,
};

export default async function GalleryPage() {
  const settings = await getPublicSettings();

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-6 py-12">
      <section className="space-y-3">
        <Badge variant="secondary">Property Gallery</Badge>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Photo Gallery
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Browse verified photographs of {siteConfig.name} across exterior,
          rooms, and common areas as they are published by the owner.
        </p>
      </section>

      <Separator />

      <GalleryView photos={settings.galleryPhotos} />
    </div>
  );
}
