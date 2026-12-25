export interface SiteConfig {
  name: string;
  businessType: string;
  address: {
    line1: string;
    landmark1: string;
    landmark2: string;
    road: string;
    city: string;
    state: string;
    country: string;
    pinCode: string | null;
    full: string;
  };
  contact: {
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
  };
  location: {
    mapCoordinates: string | null;
  };
}

export const siteConfig: SiteConfig = {
  name: "Sahu Residency",
  businessType: "Owner-operated monthly residential rental property",
  address: {
    line1: "New Medical College Area",
    landmark1: "Behind Ahuja Garej",
    landmark2: "Near Gupta Kirana",
    road: "By Pass Road",
    city: "Chandrapur",
    state: "Maharashtra",
    country: "India",
    pinCode: null,
    full: "New Medical College Area, Behind Ahuja Garej, Near Gupta Kirana, By Pass Road, Chandrapur, Maharashtra, India",
  },
  contact: {
    phone: null,
    whatsapp: null,
    email: null,
  },
  location: {
    mapCoordinates: null,
  },
};
