import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, validateSessionToken } from "@/lib/auth";

const PUBLIC_EXACT_PATHS = [
  "/login",
  "/api/login",
  "/api/logout",
  "/favicon.ico",
];

const PUBLIC_PREFIX_PATHS = ["/_next", "/assets"];

const ADMIN_PATHS = [
  "/admin",
  "/admin/uploads",
  "/api/users",
  "/api/db-test",
  "/api/datasets",
  "/api/import",
];

function matchesPath(pathname: string, paths: string[]) {
  return paths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    PUBLIC_EXACT_PATHS.includes(pathname) ||
    matchesPath(pathname, PUBLIC_PREFIX_PATHS)
  ) {
    return NextResponse.next();
  }

  let user = null;

  try {
    const cookieValue = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    user = await validateSessionToken(cookieValue);
  } catch (error) {
    console.error("SESSION VALIDATION ERROR:", error);

    return pathname.startsWith("/api/")
      ? NextResponse.json(
          { success: false, message: "Authentication service unavailable." },
          { status: 503 }
        )
      : new NextResponse("Authentication service temporarily unavailable.", {
          status: 503,
        });
  }

  if (!user) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (matchesPath(pathname, ADMIN_PATHS) && user.role !== "admin") {
    return pathname.startsWith("/api/")
      ? NextResponse.json(
          { success: false, message: "Administrator access required." },
          { status: 403 }
        )
      : new NextResponse("Administrator access required.", { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
