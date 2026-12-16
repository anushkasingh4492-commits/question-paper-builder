import { NextRequest, NextResponse } from "next/server";
import { readSessionToken } from "@/lib/auth";

const PUBLIC_PATHS = ["/login", "/api/login", "/api/logout", "/_next", "/assets", "/favicon.ico"];
const ADMIN_PATHS = ["/admin", "/api/users", "/api/db-test", "/api/datasets", "/api/import"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return NextResponse.next();

  let user = null;
  try {
    user = readSessionToken(request.cookies.get("paper_tree_session")?.value);
  } catch {
    user = null;
  }

  if (!user) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ success: false, message: "Authentication required." }, { status: 401 });
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (ADMIN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`)) && user.role !== "admin") {
    return pathname.startsWith("/api/")
      ? NextResponse.json({ success: false, message: "Administrator access required." }, { status: 403 })
      : NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = { matcher: ["/((?!.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"] };
