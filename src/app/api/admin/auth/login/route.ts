import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_SESSION_COOKIE, signAdminToken } from "@/lib/auth/jwt";
import { verifyPassword } from "@/lib/auth/password";
import { getAdminCookieOptions } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { AdminUserModel } from "@/lib/db/models";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const email = parsed.data.email.toLowerCase();
    const adminUser = await AdminUserModel.findOne({ email });

    if (!adminUser) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(
      parsed.data.password,
      adminUser.passwordHash
    );

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    adminUser.lastLoginAt = new Date();
    await adminUser.save();

    const token = await signAdminToken({
      sub: String(adminUser._id),
      email: adminUser.email,
      name: adminUser.name,
      role: adminUser.role,
    });

    const response = NextResponse.json({ ok: true });
    response.cookies.set(ADMIN_SESSION_COOKIE, token, getAdminCookieOptions());
    return response;
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
