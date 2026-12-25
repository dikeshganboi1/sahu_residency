import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/connect";
import { PropertyVisitModel, RoomModel } from "@/lib/db/models";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const visitSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  phone: z
    .string()
    .trim()
    .refine((val) => {
      const digits = val.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }, "Please enter a valid 10-digit phone number."),
  preferredDate: z.string().min(1, "Please select a preferred date."),
  preferredTimeSlot: z.string().trim().min(1, "Please select a time slot."),
  notes: z.string().trim().nullable().optional(),
  roomSlug: z.string().trim().nullable().optional(),
  honeypot: z.string().optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`visit:${ip}`, 5, 60_000);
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
    const parsed = visitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid visit request.",
        },
        { status: 400 }
      );
    }

    if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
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

    await PropertyVisitModel.create({
      name: parsed.data.name,
      phone: parsed.data.phone,
      preferredDate: new Date(parsed.data.preferredDate),
      preferredTimeSlot: parsed.data.preferredTimeSlot,
      roomSlug,
      roomId,
      status: "requested",
      notes: parsed.data.notes || null,
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Public visit error:", error);
    return NextResponse.json(
      { error: "Unable to submit visit request right now. Please try again." },
      { status: 500 }
    );
  }
}
