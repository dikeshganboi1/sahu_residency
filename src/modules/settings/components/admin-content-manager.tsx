"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit,
  ImagePlus,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { IGalleryImage } from "@/lib/db/models";
import {
  createFaqAction,
  deleteFaqAction,
  deleteGalleryImageAction,
  reorderFaqsAction,
  reorderGalleryImagesAction,
  toggleFaqPublishedAction,
  updateCmsContentAction,
  updateFaqAction,
  uploadGalleryImageAction,
} from "../admin-actions";
import type { AdminFaqItem, AdminSettingsData } from "../admin-queries";

const GALLERY_CATEGORIES: IGalleryImage["category"][] = [
  "Exterior",
  "Rooms",
  "Bathrooms",
  "Kitchen",
  "Common Areas",
  "Parking",
];

export function AdminContentManager({
  settings,
  faqs,
}: {
  settings: AdminSettingsData;
  faqs: AdminFaqItem[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // CMS Copy state
  const [heroHeadline, setHeroHeadline] = useState(
    settings.cmsContent.heroHeadline ?? ""
  );
  const [heroSubheadline, setHeroSubheadline] = useState(
    settings.cmsContent.heroSubheadline ?? ""
  );
  const [aboutSummary, setAboutSummary] = useState(
    settings.cmsContent.aboutSummary ?? ""
  );
  const [rentalPolicies, setRentalPolicies] = useState(
    settings.cmsContent.rentalPolicies ?? ""
  );
  const [seoTitle, setSeoTitle] = useState(settings.cmsContent.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(
    settings.cmsContent.seoDescription ?? ""
  );
  const [cmsFeedback, setCmsFeedback] = useState<string | null>(null);

  // Gallery state
  const [galleryCategory, setGalleryCategory] =
    useState<IGalleryImage["category"]>("Exterior");
  const [galleryCaption, setGalleryCaption] = useState("");
  const [galleryError, setGalleryError] = useState<string | null>(null);

  // FAQ state
  const [faqDialogOpen, setFaqDialogOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<AdminFaqItem | null>(null);
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");
  const [faqCategory, setFaqCategory] = useState("Monthly Rent");
  const [faqPublished, setFaqPublished] = useState(true);
  const [faqError, setFaqError] = useState<string | null>(null);

  function handleSaveCms(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCmsFeedback(null);
    startTransition(async () => {
      const res = await updateCmsContentAction({
        heroHeadline: heroHeadline || null,
        heroSubheadline: heroSubheadline || null,
        aboutSummary: aboutSummary || null,
        rentalPolicies: rentalPolicies || null,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
      });
      setCmsFeedback(
        res.ok
          ? "Website content & SEO saved."
          : (res.error ?? "Failed to save.")
      );
      if (res.ok) router.refresh();
    });
  }

  function handleGalleryUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalleryError(null);
    const formData = new FormData(event.currentTarget);
    const file = formData.get("file");
    if (file instanceof File && file.size > 4 * 1024 * 1024) {
      setGalleryError("Photo must be 4 MB or smaller for upload.");
      return;
    }
    formData.set("category", galleryCategory);
    const formEl = event.currentTarget;

    startTransition(async () => {
      const res = await uploadGalleryImageAction(formData);
      if (!res.ok) {
        setGalleryError(res.error ?? "Failed to upload photo.");
        return;
      }
      setGalleryCaption("");
      formEl.reset();
      router.refresh();
    });
  }

  function handleMoveGallery(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= settings.galleryImages.length) return;
    const copy = [...settings.galleryImages];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);

    startTransition(async () => {
      await reorderGalleryImagesAction(copy.map((img) => img.publicId));
      router.refresh();
    });
  }

  function handleDeleteGallery(publicId: string) {
    setGalleryError(null);
    startTransition(async () => {
      const res = await deleteGalleryImageAction(publicId);
      if (!res.ok) setGalleryError(res.error ?? "Failed to delete photo.");
      router.refresh();
    });
  }

  function openNewFaqDialog() {
    setEditingFaq(null);
    setFaqQuestion("");
    setFaqAnswer("");
    setFaqCategory("Monthly Rent");
    setFaqPublished(true);
    setFaqError(null);
    setFaqDialogOpen(true);
  }

  function openEditFaqDialog(faq: AdminFaqItem) {
    setEditingFaq(faq);
    setFaqQuestion(faq.question);
    setFaqAnswer(faq.answer);
    setFaqCategory(faq.category);
    setFaqPublished(faq.isPublished);
    setFaqError(null);
    setFaqDialogOpen(true);
  }

  function handleSaveFaq(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFaqError(null);
    const payload = {
      question: faqQuestion,
      answer: faqAnswer,
      category: faqCategory,
      isPublished: faqPublished,
    };

    startTransition(async () => {
      const res = editingFaq
        ? await updateFaqAction(editingFaq.id, payload)
        : await createFaqAction(payload);
      if (!res.ok) {
        setFaqError(res.error ?? "Failed to save FAQ.");
        return;
      }
      setFaqDialogOpen(false);
      router.refresh();
    });
  }

  function handleMoveFaq(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= faqs.length) return;
    const copy = [...faqs];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);

    startTransition(async () => {
      await reorderFaqsAction(copy.map((f) => f.id));
      router.refresh();
    });
  }

  return (
    <Tabs defaultValue="copy" className="space-y-6">
      <TabsList>
        <TabsTrigger value="copy">Website Copy &amp; SEO</TabsTrigger>
        <TabsTrigger value="gallery">Property Gallery</TabsTrigger>
        <TabsTrigger value="faqs">FAQs</TabsTrigger>
      </TabsList>

      {/* Website Copy & SEO */}
      <TabsContent value="copy">
        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="font-heading text-xl">
              Public Website Copy &amp; SEO
            </CardTitle>
            <CardDescription>
              Leave fields blank to use the default verified copy.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveCms} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="heroHeadline">Homepage Hero Headline</Label>
                <Input
                  id="heroHeadline"
                  placeholder="Monthly Residential Accommodation at Sahu Residency"
                  value={heroHeadline}
                  onChange={(e) => setHeroHeadline(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="heroSubheadline">
                  Homepage Hero Subheadline
                </Label>
                <Textarea
                  id="heroSubheadline"
                  rows={2}
                  value={heroSubheadline}
                  onChange={(e) => setHeroSubheadline(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="aboutSummary">About Page Intro</Label>
                <Textarea
                  id="aboutSummary"
                  rows={3}
                  value={aboutSummary}
                  onChange={(e) => setAboutSummary(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rentalPolicies">
                  Rental Policies (Optional)
                </Label>
                <Textarea
                  id="rentalPolicies"
                  rows={4}
                  placeholder="Notice period, visitor rules, quiet hours, etc."
                  value={rentalPolicies}
                  onChange={(e) => setRentalPolicies(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="seoTitle">SEO Title Override</Label>
                  <Input
                    id="seoTitle"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seoDescription">
                    SEO Description Override
                  </Label>
                  <Input
                    id="seoDescription"
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                  />
                </div>
              </div>

              {cmsFeedback && (
                <p className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs">
                  <CheckCircle2 className="h-4 w-4 text-status-available" />
                  {cmsFeedback}
                </p>
              )}

              <Button
                type="submit"
                disabled={isPending}
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                {isPending ? "Saving..." : "Save Website Content"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Property Gallery */}
      <TabsContent value="gallery">
        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="font-heading text-xl">
              Property Gallery Photos
            </CardTitle>
            <CardDescription>
              Upload real property photographs (JPEG, PNG, WebP, max 4 MB)
              categorized for the public /gallery page.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form
              onSubmit={handleGalleryUpload}
              className="grid gap-3 sm:grid-cols-4 sm:items-end"
            >
              <div className="space-y-1.5">
                <Label htmlFor="gallery-file">Photo File *</Label>
                <Input
                  id="gallery-file"
                  name="file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Category *</Label>
                <Select
                  value={galleryCategory}
                  onValueChange={(val) => {
                    if (val)
                      setGalleryCategory(val as IGalleryImage["category"]);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GALLERY_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gallery-caption">Caption (Optional)</Label>
                <Input
                  id="gallery-caption"
                  name="caption"
                  placeholder="e.g., Front building view"
                  value={galleryCaption}
                  onChange={(e) => setGalleryCaption(e.target.value)}
                />
              </div>

              <Button type="submit" disabled={isPending}>
                <ImagePlus className="h-4 w-4" />
                Upload Photo
              </Button>
            </form>

            {galleryError && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {galleryError}
              </p>
            )}

            {settings.galleryImages.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No gallery photos uploaded yet.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {settings.galleryImages.map((image, index) => (
                  <div
                    key={image.publicId}
                    className="overflow-hidden rounded-lg border border-border bg-background"
                  >
                    <div className="relative aspect-[4/3] bg-secondary/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image.url}
                        alt={image.caption ?? image.category}
                        className="h-full w-full object-cover"
                      />
                      <Badge className="absolute top-2 left-2">
                        {image.category}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-2.5">
                      <p className="truncate text-xs text-muted-foreground">
                        {image.caption || image.category}
                      </p>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-xs"
                          disabled={isPending || index === 0}
                          onClick={() => handleMoveGallery(index, -1)}
                          aria-label="Move gallery photo up"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-xs"
                          disabled={
                            isPending ||
                            index === settings.galleryImages.length - 1
                          }
                          onClick={() => handleMoveGallery(index, 1)}
                          aria-label="Move gallery photo down"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon-xs"
                          disabled={isPending}
                          onClick={() => handleDeleteGallery(image.publicId)}
                          aria-label="Delete gallery photo"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* FAQs */}
      <TabsContent value="faqs">
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="font-heading text-xl">
                Frequently Asked Questions
              </CardTitle>
              <CardDescription>
                Published FAQs appear immediately on the public /faq page.
              </CardDescription>
            </div>
            <Dialog open={faqDialogOpen} onOpenChange={setFaqDialogOpen}>
              <DialogTrigger
                render={
                  <Button
                    type="button"
                    onClick={openNewFaqDialog}
                    className="bg-accent text-accent-foreground hover:bg-accent/90"
                  >
                    <Plus className="h-4 w-4" />
                    Add FAQ
                  </Button>
                }
              />
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="font-heading">
                    {editingFaq ? "Edit FAQ" : "Add FAQ"}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSaveFaq} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="faq-category">Category *</Label>
                    <Input
                      id="faq-category"
                      required
                      value={faqCategory}
                      onChange={(e) => setFaqCategory(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="faq-question">Question *</Label>
                    <Input
                      id="faq-question"
                      required
                      value={faqQuestion}
                      onChange={(e) => setFaqQuestion(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="faq-answer">Answer *</Label>
                    <Textarea
                      id="faq-answer"
                      rows={4}
                      required
                      value={faqAnswer}
                      onChange={(e) => setFaqAnswer(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="faq-published"
                      checked={faqPublished}
                      onCheckedChange={setFaqPublished}
                    />
                    <Label htmlFor="faq-published">Publish on website</Label>
                  </div>
                  {faqError && (
                    <p className="text-xs text-destructive">{faqError}</p>
                  )}
                  <Button type="submit" disabled={isPending} className="w-full">
                    {isPending ? "Saving..." : "Save FAQ"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent className="space-y-3">
            {faqs.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No FAQs created yet. Click &ldquo;Add FAQ&rdquo; to publish
                owner-confirmed answers.
              </p>
            ) : (
              faqs.map((faq, index) => (
                <div
                  key={faq.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-background p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{faq.category}</Badge>
                      <span className="font-medium text-foreground">
                        {faq.question}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {faq.answer}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Switch
                      checked={faq.isPublished}
                      disabled={isPending}
                      onCheckedChange={(checked) => {
                        startTransition(async () => {
                          await toggleFaqPublishedAction(faq.id, checked);
                          router.refresh();
                        });
                      }}
                      aria-label={`Publish ${faq.question}`}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      disabled={isPending || index === 0}
                      onClick={() => handleMoveFaq(index, -1)}
                      aria-label="Move FAQ up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      disabled={isPending || index === faqs.length - 1}
                      onClick={() => handleMoveFaq(index, 1)}
                      aria-label="Move FAQ down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      onClick={() => openEditFaqDialog(faq)}
                      aria-label="Edit FAQ"
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-xs"
                      disabled={isPending}
                      onClick={() => {
                        startTransition(async () => {
                          await deleteFaqAction(faq.id);
                          router.refresh();
                        });
                      }}
                      aria-label="Delete FAQ"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
