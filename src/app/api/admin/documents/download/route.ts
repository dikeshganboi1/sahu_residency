import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { getPrivateDocumentSignedUrl } from "@/lib/media/private-storage";

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const key = request.nextUrl.searchParams.get("key")?.trim();
  if (!key || key.includes("..")) {
    return NextResponse.json(
      { error: "Invalid document key." },
      { status: 400 }
    );
  }

  try {
    const signedUrl = await getPrivateDocumentSignedUrl(key);
    return NextResponse.redirect(signedUrl);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to generate download URL.",
      },
      { status: 500 }
    );
  }
}
