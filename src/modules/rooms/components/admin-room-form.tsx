"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ImagePlus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import {
  createRoomAction,
  deleteRoomImageAction,
  reorderRoomImagesAction,
  updateRoomAction,
  uploadRoomImageAction,
} from "../admin-actions";
import type { AdminRoom } from "../admin-queries";
import type { RoomAvailabilityStatus, RoomFurnishingStatus } from "../types";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function AdminRoomForm({ room }: { room?: AdminRoom }) {
  const router = useRouter();
  const isEdit = Boolean(room);
  const [isPending, startTransition] = useTransition();

  const [roomNumber, setRoomNumber] = useState(room?.roomNumber ?? "");
  const [title, setTitle] = useState(room?.title ?? "");
  const [slug, setSlug] = useState(room?.slug ?? "");
  const [roomType, setRoomType] = useState(room?.roomType ?? "");
  const [description, setDescription] = useState(room?.description ?? "");
  const [monthlyRentRupees, setMonthlyRentRupees] = useState(
    room ? String(room.monthlyRentPaise / 100) : ""
  );
  const [securityDepositRupees, setSecurityDepositRupees] = useState(
    room ? String(room.securityDepositPaise / 100) : ""
  );
  const [sizeSqFt, setSizeSqFt] = useState(
    room?.sizeSqFt ? String(room.sizeSqFt) : ""
  );
  const [furnishingStatus, setFurnishingStatus] =
    useState<RoomFurnishingStatus>(room?.furnishingStatus ?? "UNFURNISHED");
  const [availabilityStatus, setAvailabilityStatus] =
    useState<RoomAvailabilityStatus>(room?.availabilityStatus ?? "available");
  const [facilitiesText, setFacilitiesText] = useState(
    room?.facilities.join(", ") ?? ""
  );
  const [rentalTerms, setRentalTerms] = useState(room?.rentalTerms ?? "");
  const [isPublished, setIsPublished] = useState(room?.isPublished ?? false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [imageAlt, setImageAlt] = useState("");
  const [imageError, setImageError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const facilities = facilitiesText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      roomNumber,
      slug: slug || slugify(title || roomNumber),
      title,
      roomType,
      description,
      monthlyRentRupees: Number(monthlyRentRupees),
      securityDepositRupees: Number(securityDepositRupees),
      sizeSqFt: sizeSqFt.trim() ? Number(sizeSqFt) : null,
      furnishingStatus,
      availabilityStatus,
      facilities,
      rentalTerms: rentalTerms.trim() || null,
      isPublished,
    };

    startTransition(async () => {
      if (isEdit && room) {
        const res = await updateRoomAction(room.id, payload);
        if (!res.ok) {
          setError(res.error ?? "Failed to update room.");
          return;
        }
        setSuccess("Room updated successfully.");
        router.refresh();
      } else {
        const res = await createRoomAction(payload);
        if (!res.ok || !res.data) {
          setError(res.error ?? "Failed to create room.");
          return;
        }
        router.push(`/admin/rooms/${res.data.id}/edit`);
        router.refresh();
      }
    });
  }

  function handleImageUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!room) return;
    setImageError(null);

    const formData = new FormData(event.currentTarget);
    const file = formData.get("file");
    if (file instanceof File && file.size > 4 * 1024 * 1024) {
      setImageError("Image must be 4 MB or smaller for upload.");
      return;
    }
    const formEl = event.currentTarget;

    startTransition(async () => {
      const res = await uploadRoomImageAction(room.id, formData);
      if (!res.ok) {
        setImageError(res.error ?? "Failed to upload image.");
        return;
      }
      setImageAlt("");
      formEl.reset();
      router.refresh();
    });
  }

  function handleMoveImage(index: number, direction: -1 | 1) {
    if (!room) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= room.images.length) return;

    const copy = [...room.images];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);

    startTransition(async () => {
      await reorderRoomImagesAction(
        room.id,
        copy.map((img) => img.publicId)
      );
      router.refresh();
    });
  }

  function handleDeleteImage(publicId: string) {
    if (!room) return;
    setImageError(null);
    startTransition(async () => {
      const res = await deleteRoomImageAction(room.id, publicId);
      if (!res.ok) {
        setImageError(res.error ?? "Failed to delete image.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            {isEdit ? `Edit Room ${room?.roomNumber}` : "Create New Room"}
          </CardTitle>
          <CardDescription>
            Enter monthly rent and security deposit in INR; values are stored
            internally as integer paise.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="roomNumber">Room Number *</Label>
                <Input
                  id="roomNumber"
                  required
                  placeholder="e.g., 101"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="title">Room Title *</Label>
                <Input
                  id="title"
                  required
                  placeholder="e.g., First Floor Single Room"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!isEdit) setSlug(slugify(e.target.value));
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="slug">URL Slug *</Label>
                <Input
                  id="slug"
                  required
                  placeholder="e.g., first-floor-single-room"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="roomType">Room Type *</Label>
                <Input
                  id="roomType"
                  required
                  placeholder="e.g., Single Room, 1RK"
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="monthlyRentRupees">Monthly Rent (INR) *</Label>
                <Input
                  id="monthlyRentRupees"
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={monthlyRentRupees}
                  onChange={(e) => setMonthlyRentRupees(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="securityDepositRupees">
                  Security Deposit (INR) *
                </Label>
                <Input
                  id="securityDepositRupees"
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={securityDepositRupees}
                  onChange={(e) => setSecurityDepositRupees(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sizeSqFt">Size (sq. ft., Optional)</Label>
                <Input
                  id="sizeSqFt"
                  type="number"
                  min={0}
                  step="1"
                  value={sizeSqFt}
                  onChange={(e) => setSizeSqFt(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Furnishing Status</Label>
                <Select
                  value={furnishingStatus}
                  onValueChange={(val) => {
                    if (val) setFurnishingStatus(val as RoomFurnishingStatus);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UNFURNISHED">Unfurnished</SelectItem>
                    <SelectItem value="SEMI_FURNISHED">
                      Semi-Furnished
                    </SelectItem>
                    <SelectItem value="FURNISHED">Furnished</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Availability Status</Label>
                <Select
                  value={availabilityStatus}
                  onValueChange={(val) => {
                    if (val)
                      setAvailabilityStatus(val as RoomAvailabilityStatus);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="available_soon">
                      Available Soon
                    </SelectItem>
                    <SelectItem value="reserved">Reserved</SelectItem>
                    <SelectItem value="occupied">Occupied</SelectItem>
                    <SelectItem value="under_maintenance">
                      Under Maintenance
                    </SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="facilities">
                Facilities (comma-separated)
              </Label>
              <Input
                id="facilities"
                placeholder="e.g., Attached Bathroom, Balcony, 24x7 Water"
                value={facilitiesText}
                onChange={(e) => setFacilitiesText(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rentalTerms">Rental Terms (Optional)</Label>
              <Textarea
                id="rentalTerms"
                rows={3}
                value={rentalTerms}
                onChange={(e) => setRentalTerms(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-border bg-background p-3">
              <Switch
                id="isPublished"
                checked={isPublished}
                onCheckedChange={setIsPublished}
              />
              <Label htmlFor="isPublished" className="cursor-pointer">
                Publish this room on the public website
              </Label>
            </div>

            {error && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}

            {success && (
              <p className="flex items-center gap-2 rounded-lg border border-status-available/30 bg-status-available/10 px-3 py-2 text-xs text-foreground">
                <CheckCircle2 className="h-4 w-4 text-status-available" />
                {success}
              </p>
            )}

            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={isPending}
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                {isPending
                  ? "Saving..."
                  : isEdit
                    ? "Save Changes"
                    : "Create Room"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/admin/rooms")}
              >
                Back to Rooms
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {isEdit && room && (
        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="font-heading text-xl">Room Photos</CardTitle>
            <CardDescription>
              Upload JPEG, PNG, or WebP photos (max 4 MB) via Cloudinary.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form
              onSubmit={handleImageUpload}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="room-photo-file">Photo File</Label>
                <Input
                  id="room-photo-file"
                  name="file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                />
              </div>
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="room-photo-alt">Alt Text (Optional)</Label>
                <Input
                  id="room-photo-alt"
                  name="alt"
                  placeholder="e.g., Room 101 interior view"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={isPending}>
                <ImagePlus className="h-4 w-4" />
                Upload Photo
              </Button>
            </form>

            {imageError && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {imageError}
              </p>
            )}

            {room.images.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No photos uploaded for this room yet.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {room.images.map((image, index) => (
                  <div
                    key={image.publicId}
                    className="overflow-hidden rounded-lg border border-border bg-background"
                  >
                    <div className="aspect-[4/3] bg-secondary/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image.url}
                        alt={image.alt}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 p-2.5">
                      <p className="truncate text-xs text-muted-foreground">
                        {image.alt}
                      </p>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-xs"
                          disabled={isPending || index === 0}
                          onClick={() => handleMoveImage(index, -1)}
                          aria-label="Move photo up"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-xs"
                          disabled={
                            isPending || index === room.images.length - 1
                          }
                          onClick={() => handleMoveImage(index, 1)}
                          aria-label="Move photo down"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon-xs"
                          disabled={isPending}
                          onClick={() => handleDeleteImage(image.publicId)}
                          aria-label="Delete photo"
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
      )}
    </div>
  );
}
