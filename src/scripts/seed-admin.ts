import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { siteConfig } from "../config/site";
import { hashPassword } from "../lib/auth/password";
import { connectToDatabase } from "../lib/db/connect";
import { AdminUserModel, SettingsModel } from "../lib/db/models";

function loadEnvFile(filename: string) {
  const filePath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(filePath)) return;

  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function main() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");

  const email = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD;

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required to run the admin seed script.");
  }

  if (!email || !password) {
    throw new Error(
      "ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD are required to seed the owner account."
    );
  }

  await connectToDatabase();

  const existingAdmin = await AdminUserModel.findOne({ email });
  if (existingAdmin) {
    console.log(`Owner admin already exists for ${email}. Skipping creation.`);
  } else {
    const passwordHash = await hashPassword(password);
    await AdminUserModel.create({
      email,
      passwordHash,
      name: `${siteConfig.name} Owner`,
      role: "owner",
      lastLoginAt: null,
    });
    console.log(`Created owner admin account for ${email}.`);
  }

  const existingSettings = await SettingsModel.findOne({ key: "default" });
  if (existingSettings) {
    console.log("Default Settings singleton already exists. Skipping creation.");
  } else {
    await SettingsModel.create({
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
      },
      billingDefaults: {
        defaultRentDueDay: 5,
        currency: "INR",
      },
      receiptSequence: 0,
      cmsContent: {
        heroHeadline: null,
        heroSubheadline: null,
        aboutSummary: null,
      },
    });
    console.log("Created default Settings singleton.");
  }
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
