import { NextResponse } from "next/server";
import { validateSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { cookies } from "next/headers";
import { ensureCoreSchema } from "@/lib/dbSchema";

export async function GET() {
  try {
    await ensureCoreSchema();

    const store = await cookies();
    const cookieValue = store.get(SESSION_COOKIE_NAME)?.value;

    const user = await validateSessionToken(cookieValue);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        instituteCode: user.instituteCode,
        role: user.role,
        subscriptions: user.subscriptions,
      },
    });
  } catch (error) {
    console.error("ME ENDPOINT ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Failed to retrieve user profile." },
      { status: 500 }
    );
  }
}