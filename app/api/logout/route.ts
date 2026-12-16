import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, revokeSession } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("paper_tree_session")?.value;
    await revokeSession(token);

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
