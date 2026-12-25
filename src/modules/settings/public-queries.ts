import { siteConfig } from "@/config/site";
import { connectToDatabase } from "@/lib/db/connect";
import { FaqModel, SettingsModel, type IGalleryImage } from "@/lib/db/models";

export interface PublicGalleryPhoto {
  id: string;
  category: IGalleryImage["category"];
  url: string;
  alt: string;
  caption?: string;
}

export interface PublicSettings {
  name: string;
  businessType: string;
  addressFull: string;
  city: string;
  state: string;
  country: string;
  pinCode: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  mapCoordinates: string | null;
  googleMapsEmbedUrl: string | null;
  galleryPhotos: PublicGalleryPhoto[];
  cms: {
    heroHeadline: string | null;
    heroSubheadline: string | null;
    aboutSummary: string | null;
    rentalPolicies: string | null;
    seoTitle: string | null;
    seoDescription: string | null;
  };
}

export interface PublicFaqItem {
  id: string;
  topic: string;
  question: string;
  answer: string;
}

const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  name: siteConfig.name,
  businessType: siteConfig.businessType,
  addressFull: siteConfig.address.full,
  city: siteConfig.address.city,
  state: siteConfig.address.state,
  country: siteConfig.address.country,
  pinCode: siteConfig.address.pinCode,
  phone: siteConfig.contact.phone,
  whatsapp: siteConfig.contact.whatsapp,
  email: siteConfig.contact.email,
  mapCoordinates: siteConfig.location.mapCoordinates,
  googleMapsEmbedUrl: null,
  galleryPhotos: [],
  cms: {
    heroHeadline: null,
    heroSubheadline: null,
    aboutSummary: null,
    rentalPolicies: null,
    seoTitle: null,
    seoDescription: null,
  },
};

export async function getPublicSettings(): Promise<PublicSettings> {
  "use cache";
  if (!process.env.MONGODB_URI) {
    return DEFAULT_PUBLIC_SETTINGS;
  }

  try {
    await connectToDatabase();
    const doc = await SettingsModel.findOne({ key: "default" })
      .select("propertyProfile contact galleryImages cmsContent")
      .lean();

    if (!doc) {
      return DEFAULT_PUBLIC_SETTINGS;
    }

    return {
      name: doc.propertyProfile?.name || siteConfig.name,
      businessType:
        doc.propertyProfile?.businessType || siteConfig.businessType,
      addressFull: doc.propertyProfile?.addressFull || siteConfig.address.full,
      city: doc.propertyProfile?.city || siteConfig.address.city,
      state: doc.propertyProfile?.state || siteConfig.address.state,
      country: doc.propertyProfile?.country || siteConfig.address.country,
      pinCode: doc.propertyProfile?.pinCode ?? siteConfig.address.pinCode,
      phone: doc.contact?.phone ?? siteConfig.contact.phone,
      whatsapp: doc.contact?.whatsapp ?? siteConfig.contact.whatsapp,
      email: doc.contact?.email ?? siteConfig.contact.email,
      mapCoordinates:
        doc.contact?.mapCoordinates ?? siteConfig.location.mapCoordinates,
      googleMapsEmbedUrl: doc.contact?.googleMapsEmbedUrl ?? null,
      galleryPhotos: [...(doc.galleryImages ?? [])]
        .sort((a, b) => a.order - b.order)
        .map((img) => ({
          id: img.publicId,
          category: img.category,
          url: img.url,
          alt: img.caption || `${siteConfig.name} — ${img.category}`,
          caption: img.caption ?? undefined,
        })),
      cms: {
        heroHeadline: doc.cmsContent?.heroHeadline ?? null,
        heroSubheadline: doc.cmsContent?.heroSubheadline ?? null,
        aboutSummary: doc.cmsContent?.aboutSummary ?? null,
        rentalPolicies: doc.cmsContent?.rentalPolicies ?? null,
        seoTitle: doc.cmsContent?.seoTitle ?? null,
        seoDescription: doc.cmsContent?.seoDescription ?? null,
      },
    };
  } catch {
    return DEFAULT_PUBLIC_SETTINGS;
  }
}

export async function getPublishedFaqs(): Promise<PublicFaqItem[]> {
  "use cache";
  if (!process.env.MONGODB_URI) {
    return [];
  }

  try {
    await connectToDatabase();
    const docs = await FaqModel.find({ isPublished: true })
      .select("question answer category order")
      .sort({ order: 1, createdAt: 1 })
      .lean();

    return docs.map((doc) => ({
      id: String(doc._id),
      topic: doc.category,
      question: doc.question,
      answer: doc.answer,
    }));
  } catch {
    return [];
  }
}
