import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  revokeSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const cookieValue = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    await revokeSession(cookieValue);

    const response = NextResponse.json({ success: true });
    response.cookies.set(clearSessionCookie());
    return response;
  } catch (error) {
    console.error("LOGOUT ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Logout failed. Please try again." },
      { status: 500 }
    );
  }
}
