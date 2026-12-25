import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

const ALLOWED_DOC_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB
const SIGNED_URL_TTL_SECONDS = 300; // 5 minutes

function getPrivateStorageConfig() {
  const endpoint = process.env.PRIVATE_STORAGE_ENDPOINT?.trim();
  const region = process.env.PRIVATE_STORAGE_REGION?.trim() || "auto";
  const bucket = process.env.PRIVATE_STORAGE_BUCKET?.trim();
  const accessKeyId = process.env.PRIVATE_STORAGE_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.PRIVATE_STORAGE_SECRET_ACCESS_KEY?.trim();

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Private document storage is not configured. Please set PRIVATE_STORAGE_ENDPOINT, PRIVATE_STORAGE_BUCKET, PRIVATE_STORAGE_ACCESS_KEY_ID, and PRIVATE_STORAGE_SECRET_ACCESS_KEY."
    );
  }

  const client = new S3Client({
    region,
    endpoint,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
    forcePathStyle: true,
  });

  return { client, bucket };
}

export function validatePrivateDocumentFile(file: File): void {
  if (!ALLOWED_DOC_MIME_TYPES.has(file.type)) {
    throw new Error(
      "Unsupported file format. Please upload a PDF, JPEG, PNG, or WebP file."
    );
  }

  if (file.size <= 0 || file.size > MAX_DOC_BYTES) {
    throw new Error("Document size must be between 1 byte and 5 MB.");
  }
}

export async function uploadPrivateDocument(
  file: File,
  folder: "tenants" | "agreements"
): Promise<{ storageKey: string }> {
  validatePrivateDocumentFile(file);
  const { client, bucket } = getPrivateStorageConfig();

  const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "bin";
  const storageKey = `${folder}/${randomUUID()}.${ext.toLowerCase()}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: storageKey,
      Body: buffer,
      ContentType: file.type,
    })
  );

  return { storageKey };
}

export async function getPrivateDocumentSignedUrl(
  storageKey: string
): Promise<string> {
  if (!storageKey) {
    throw new Error("Document key is required.");
  }
  const { client, bucket } = getPrivateStorageConfig();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: storageKey,
  });
  return getSignedUrl(client, command, { expiresIn: SIGNED_URL_TTL_SECONDS });
}

export async function deletePrivateDocument(storageKey: string): Promise<void> {
  if (!storageKey) return;
  const { client, bucket } = getPrivateStorageConfig();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: storageKey,
    })
  );
}
