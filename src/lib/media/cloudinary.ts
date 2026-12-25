import { v2 as cloudinary } from "cloudinary";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
}

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in your environment."
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return cloudinary;
}

export function validatePublicImageFile(file: File): void {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new Error(
      "Unsupported image format. Please upload a JPEG, PNG, or WebP image."
    );
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image size must be between 1 byte and 5 MB.");
  }
}

export async function uploadPublicImage(
  file: File,
  folder: "sahu-residency/rooms" | "sahu-residency/gallery"
): Promise<CloudinaryUploadResult> {
  validatePublicImageFile(file);
  const client = getCloudinaryConfig();

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const uploadStream = client.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result?.secure_url || !result?.public_id) {
          reject(
            new Error(error?.message ?? "Failed to upload image to Cloudinary.")
          );
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    uploadStream.end(buffer);
  });
}

export async function deletePublicImage(publicId: string): Promise<void> {
  if (!publicId) return;
  const client = getCloudinaryConfig();
  await client.uploader.destroy(publicId, { resource_type: "image" });
}
