"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { FaqModel, SettingsModel, type IGalleryImage } from "@/lib/db/models";
import { deletePublicImage, uploadPublicImage } from "@/lib/media/cloudinary";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

const settingsSchema = z.object({
  name: z.string().trim().min(2, "Property name is required."),
  addressFull: z.string().trim().min(5, "Full address is required."),
  pinCode: z.string().trim().nullable().optional(),
  phone: z.string().trim().nullable().optional(),
  whatsapp: z.string().trim().nullable().optional(),
  email: z
    .union([z.string().trim().email("Invalid email."), z.literal(""), z.null()])
    .optional(),
  mapCoordinates: z.string().trim().nullable().optional(),
  googleMapsEmbedUrl: z
    .union([z.string().trim().url("Invalid Google Maps URL."), z.literal(""), z.null()])
    .optional(),
  defaultRentDueDay: z.coerce.number().int().min(1).max(28),
  receiptPrefix: z.string().trim().min(1, "Receipt prefix is required."),
  expenseCategories: z.array(z.string().trim().min(1)).min(1),
});

const cmsSchema = z.object({
  heroHeadline: z.string().trim().nullable().optional(),
  heroSubheadline: z.string().trim().nullable().optional(),
  aboutSummary: z.string().trim().nullable().optional(),
  rentalPolicies: z.string().trim().nullable().optional(),
  seoTitle: z.string().trim().nullable().optional(),
  seoDescription: z.string().trim().nullable().optional(),
});

const galleryCategorySchema = z.enum([
  "Exterior",
  "Rooms",
  "Bathrooms",
  "Kitchen",
  "Common Areas",
  "Parking",
]);

const faqSchema = z.object({
  question: z.string().trim().min(5, "Question must be at least 5 characters."),
  answer: z.string().trim().min(5, "Answer must be at least 5 characters."),
  category: z.string().trim().min(2, "Category is required."),
  isPublished: z.boolean().default(true),
});

function revalidatePublicSite() {
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/gallery");
  revalidatePath("/faq");
  revalidatePath("/contact");
  revalidatePath("/rooms");
  revalidatePath("/admin/content");
  revalidatePath("/admin/settings");
}

export async function updateSettingsAction(
  payload: z.input<typeof settingsSchema>
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = settingsSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid settings payload.",
    };
  }

  await connectToDatabase();
  const settings = await SettingsModel.findOne({ key: "default" });
  if (!settings) {
    return { ok: false, error: "Settings singleton not found." };
  }

  const d = parsed.data;
  const before = {
    name: settings.propertyProfile.name,
    phone: settings.contact.phone,
    whatsapp: settings.contact.whatsapp,
  };

  settings.propertyProfile.name = d.name;
  settings.propertyProfile.addressFull = d.addressFull;
  settings.propertyProfile.pinCode = d.pinCode || null;
  settings.contact.phone = d.phone || null;
  settings.contact.whatsapp = d.whatsapp || null;
  settings.contact.email = d.email || null;
  settings.contact.mapCoordinates = d.mapCoordinates || null;
  settings.contact.googleMapsEmbedUrl = d.googleMapsEmbedUrl || null;
  settings.billingDefaults.defaultRentDueDay = d.defaultRentDueDay;
  settings.billingDefaults.receiptPrefix = d.receiptPrefix;
  settings.expenseCategories = d.expenseCategories;

  await settings.save();

  await recordAuditLog({
    actorId: session.sub,
    action: "settings.update",
    entityType: "Settings",
    entityId: "default",
    before,
    after: {
      name: settings.propertyProfile.name,
      phone: settings.contact.phone,
      whatsapp: settings.contact.whatsapp,
    },
  });

  revalidatePublicSite();
  return { ok: true };
}

export async function updateCmsContentAction(
  payload: z.input<typeof cmsSchema>
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = cmsSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid CMS content.",
    };
  }

  await connectToDatabase();
  const settings = await SettingsModel.findOne({ key: "default" });
  if (!settings) {
    return { ok: false, error: "Settings singleton not found." };
  }

  const d = parsed.data;
  settings.cmsContent = {
    heroHeadline: d.heroHeadline || null,
    heroSubheadline: d.heroSubheadline || null,
    aboutSummary: d.aboutSummary || null,
    rentalPolicies: d.rentalPolicies || null,
    seoTitle: d.seoTitle || null,
    seoDescription: d.seoDescription || null,
  };

  await settings.save();

  await recordAuditLog({
    actorId: session.sub,
    action: "cms.update",
    entityType: "Settings",
    entityId: "default",
    after: settings.cmsContent,
  });

  revalidatePublicSite();
  return { ok: true };
}

export async function uploadGalleryImageAction(
  formData: FormData
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const file = formData.get("file");
  const rawCategory = String(formData.get("category") ?? "");
  const caption = String(formData.get("caption") ?? "").trim() || null;

  const parsedCategory = galleryCategorySchema.safeParse(rawCategory);
  if (!parsedCategory.success) {
    return { ok: false, error: "Please select a valid gallery category." };
  }
  if (!(file instanceof File)) {
    return { ok: false, error: "Please select an image file." };
  }

  try {
    await connectToDatabase();
    const settings = await SettingsModel.findOne({ key: "default" });
    if (!settings) {
      return { ok: false, error: "Settings singleton not found." };
    }

    const uploaded = await uploadPublicImage(file, "sahu-residency/gallery");
    const existing = settings.galleryImages ?? [];
    const nextOrder =
      existing.length > 0 ? Math.max(...existing.map((i) => i.order)) + 1 : 0;

    const newImage: IGalleryImage = {
      url: uploaded.url,
      publicId: uploaded.publicId,
      category: parsedCategory.data,
      caption,
      order: nextOrder,
    };

    settings.galleryImages = [...existing, newImage];
    await settings.save();

    await recordAuditLog({
      actorId: session.sub,
      action: "gallery.image_upload",
      entityType: "Settings",
      entityId: "default",
      after: { publicId: uploaded.publicId, category: parsedCategory.data },
    });

    revalidatePublicSite();
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to upload photo.",
    };
  }
}

export async function reorderGalleryImagesAction(
  orderedPublicIds: string[]
): Promise<ActionResult> {
  const session = await requireAdminSession();
  await connectToDatabase();
  const settings = await SettingsModel.findOne({ key: "default" });
  if (!settings) return { ok: false, error: "Settings singleton not found." };

  const orderMap = new Map<string, number>();
  orderedPublicIds.forEach((pid, idx) => orderMap.set(pid, idx));

  settings.galleryImages = (settings.galleryImages ?? [])
    .map((img) => ({
      url: img.url,
      publicId: img.publicId,
      category: img.category,
      caption: img.caption ?? null,
      order: orderMap.get(img.publicId) ?? img.order,
    }))
    .sort((a, b) => a.order - b.order);

  await settings.save();

  await recordAuditLog({
    actorId: session.sub,
    action: "gallery.image_reorder",
    entityType: "Settings",
    entityId: "default",
    after: { orderedPublicIds },
  });

  revalidatePublicSite();
  return { ok: true };
}

export async function deleteGalleryImageAction(
  publicId: string
): Promise<ActionResult> {
  const session = await requireAdminSession();
  try {
    await connectToDatabase();
    const settings = await SettingsModel.findOne({ key: "default" });
    if (!settings) return { ok: false, error: "Settings singleton not found." };

    await deletePublicImage(publicId);
    settings.galleryImages = (settings.galleryImages ?? []).filter(
      (img) => img.publicId !== publicId
    );
    await settings.save();

    await recordAuditLog({
      actorId: session.sub,
      action: "gallery.image_delete",
      entityType: "Settings",
      entityId: "default",
      before: { publicId },
    });

    revalidatePublicSite();
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to delete photo.",
    };
  }
}

export async function createFaqAction(
  payload: z.input<typeof faqSchema>
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = faqSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid FAQ.",
    };
  }

  await connectToDatabase();
  const count = await FaqModel.countDocuments();
  const created = await FaqModel.create({
    question: parsed.data.question,
    answer: parsed.data.answer,
    category: parsed.data.category,
    order: count,
    isPublished: parsed.data.isPublished,
  });

  await recordAuditLog({
    actorId: session.sub,
    action: "faq.create",
    entityType: "Faq",
    entityId: String(created._id),
    after: { question: created.question, category: created.category },
  });

  revalidatePublicSite();
  return { ok: true };
}

export async function updateFaqAction(
  id: string,
  payload: z.input<typeof faqSchema>
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid FAQ ID." };

  const parsed = faqSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid FAQ.",
    };
  }

  await connectToDatabase();
  const faq = await FaqModel.findById(id);
  if (!faq) return { ok: false, error: "FAQ not found." };

  faq.question = parsed.data.question;
  faq.answer = parsed.data.answer;
  faq.category = parsed.data.category;
  faq.isPublished = parsed.data.isPublished;
  await faq.save();

  await recordAuditLog({
    actorId: session.sub,
    action: "faq.update",
    entityType: "Faq",
    entityId: String(faq._id),
    after: { question: faq.question, isPublished: faq.isPublished },
  });

  revalidatePublicSite();
  return { ok: true };
}

export async function toggleFaqPublishedAction(
  id: string,
  isPublished: boolean
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid FAQ ID." };

  await connectToDatabase();
  const faq = await FaqModel.findById(id);
  if (!faq) return { ok: false, error: "FAQ not found." };

  faq.isPublished = isPublished;
  await faq.save();

  await recordAuditLog({
    actorId: session.sub,
    action: "faq.toggle_published",
    entityType: "Faq",
    entityId: String(faq._id),
    after: { isPublished },
  });

  revalidatePublicSite();
  return { ok: true };
}

export async function reorderFaqsAction(
  orderedIds: string[]
): Promise<ActionResult> {
  const session = await requireAdminSession();
  await connectToDatabase();

  await Promise.all(
    orderedIds
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id, index) => FaqModel.findByIdAndUpdate(id, { order: index }))
  );

  await recordAuditLog({
    actorId: session.sub,
    action: "faq.reorder",
    entityType: "Faq",
    entityId: "bulk",
    after: { orderedIds },
  });

  revalidatePublicSite();
  return { ok: true };
}

export async function deleteFaqAction(id: string): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(id)) return { ok: false, error: "Invalid FAQ ID." };

  await connectToDatabase();
  const deleted = await FaqModel.findByIdAndDelete(id);
  if (!deleted) return { ok: false, error: "FAQ not found." };

  await recordAuditLog({
    actorId: session.sub,
    action: "faq.delete",
    entityType: "Faq",
    entityId: id,
    before: { question: deleted.question },
  });

  revalidatePublicSite();
  return { ok: true };
}
