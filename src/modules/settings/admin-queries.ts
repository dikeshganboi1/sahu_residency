import { siteConfig } from "@/config/site";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { FaqModel, SettingsModel, type IGalleryImage } from "@/lib/db/models";

export interface AdminSettingsData {
  propertyProfile: {
    name: string;
    businessType: string;
    addressFull: string;
    city: string;
    state: string;
    country: string;
    pinCode: string | null;
  };
  contact: {
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
    mapCoordinates: string | null;
    googleMapsEmbedUrl: string | null;
  };
  billingDefaults: {
    defaultRentDueDay: number;
    receiptPrefix: string;
    currency: "INR";
  };
  expenseCategories: string[];
  galleryImages: IGalleryImage[];
  cmsContent: {
    heroHeadline: string | null;
    heroSubheadline: string | null;
    aboutSummary: string | null;
    rentalPolicies: string | null;
    seoTitle: string | null;
    seoDescription: string | null;
  };
}

export interface AdminFaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  order: number;
  isPublished: boolean;
}

export async function getAdminSettings(): Promise<AdminSettingsData> {
  await requireAdminSession();
  await connectToDatabase();

  let doc = await SettingsModel.findOne({ key: "default" }).lean();
  if (!doc) {
    const created = await SettingsModel.create({
      key: "default",
      propertyProfile: {
        name: siteConfig.name,
        businessType: siteConfig.businessType,
        addressFull: siteConfig.address.full,
        city: siteConfig.address.city,
        state: siteConfig.address.state,
        country: siteConfig.address.country,
        pinCode: siteConfig.address.pinCode,
      },
      contact: {
        phone: siteConfig.contact.phone,
        whatsapp: siteConfig.contact.whatsapp,
        email: siteConfig.contact.email,
        mapCoordinates: siteConfig.location.mapCoordinates,
        googleMapsEmbedUrl: null,
      },
    });
    doc = created.toObject();
  }

  return {
    propertyProfile: {
      name: doc.propertyProfile.name,
      businessType: doc.propertyProfile.businessType,
      addressFull: doc.propertyProfile.addressFull,
      city: doc.propertyProfile.city,
      state: doc.propertyProfile.state,
      country: doc.propertyProfile.country,
      pinCode: doc.propertyProfile.pinCode ?? null,
    },
    contact: {
      phone: doc.contact.phone ?? null,
      whatsapp: doc.contact.whatsapp ?? null,
      email: doc.contact.email ?? null,
      mapCoordinates: doc.contact.mapCoordinates ?? null,
      googleMapsEmbedUrl: doc.contact.googleMapsEmbedUrl ?? null,
    },
    billingDefaults: {
      defaultRentDueDay: doc.billingDefaults?.defaultRentDueDay ?? 5,
      receiptPrefix: doc.billingDefaults?.receiptPrefix ?? "SR-",
      currency: "INR",
    },
    expenseCategories: doc.expenseCategories ?? [],
    galleryImages: [...(doc.galleryImages ?? [])].sort(
      (a, b) => a.order - b.order
    ),
    cmsContent: {
      heroHeadline: doc.cmsContent?.heroHeadline ?? null,
      heroSubheadline: doc.cmsContent?.heroSubheadline ?? null,
      aboutSummary: doc.cmsContent?.aboutSummary ?? null,
      rentalPolicies: doc.cmsContent?.rentalPolicies ?? null,
      seoTitle: doc.cmsContent?.seoTitle ?? null,
      seoDescription: doc.cmsContent?.seoDescription ?? null,
    },
  };
}

export async function getAdminFaqs(): Promise<AdminFaqItem[]> {
  await requireAdminSession();
  await connectToDatabase();
  const docs = await FaqModel.find().sort({ order: 1, createdAt: 1 }).lean();
  return docs.map((doc) => ({
    id: String(doc._id),
    question: doc.question,
    answer: doc.answer,
    category: doc.category,
    order: doc.order,
    isPublished: Boolean(doc.isPublished),
  }));
}
