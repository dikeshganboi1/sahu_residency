import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/connect";
import { InquiryModel, RoomModel } from "@/lib/db/models";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const inquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  phone: z
    .string()
    .trim()
    .refine((val) => {
      const digits = val.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }, "Please enter a valid 10-digit phone number."),
  email: z
    .union([z.string().trim().email("Invalid email."), z.literal(""), z.null()])
    .optional(),
  message: z
    .string()
    .trim()
    .min(10, "Please enter a message of at least 10 characters."),
  roomSlug: z.string().trim().nullable().optional(),
  honeypot: z.string().optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`inquiry:${ip}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many requests. Please try again in ${limit.retryAfterSeconds} seconds.`,
      },
      { status: 429 }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = inquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid inquiry submission.",
        },
        { status: 400 }
      );
    }

    if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
      // Silently succeed for bots without storing spam
      return NextResponse.json({ ok: true });
    }

    await connectToDatabase();

    let roomId = null;
    const roomSlug = parsed.data.roomSlug?.toLowerCase() || null;
    if (roomSlug) {
      const room = await RoomModel.findOne({
        slug: roomSlug,
        isPublished: true,
        isArchived: false,
      })
        .select("_id")
        .lean();
      roomId = room?._id ?? null;
    }

    await InquiryModel.create({
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
      message: parsed.data.message,
      roomSlug,
      roomId,
      status: "new",
      notes: null,
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Public inquiry error:", error);
    return NextResponse.json(
      { error: "Unable to submit inquiry right now. Please try again." },
      { status: 500 }
    );
  }
}
