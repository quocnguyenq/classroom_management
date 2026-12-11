import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_PREFIXES } from "@/lib/nav";
import { isStaff } from "@/lib/roles";
import { readSessionToken, SESSION_COOKIE } from "@/lib/session-token";

const PUBLIC_PAGES = new Set([
  "/",
  "/chuong-trinh",
  "/lich-khai-giang",
  "/bai-viet",
  "/lien-he",
  "/dang-nhap",
  "/quy-che-diem-danh",
  "/gv/dang-nhap",
]);

const PUBLIC_API = ["/api/auth/login", "/api/auth/logout", "/api/contact", "/api/cron/finalize", "/api/dev/room-proof", "/api/health"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const user = token ? await readSessionToken(token) : null;

  if (pathname.startsWith("/api/")) {
    if (PUBLIC_API.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
      return NextResponse.next();
    }
    if (!user) return NextResponse.json({ code: "AUTH", message: "Bạn cần đăng nhập." }, { status: 401 });
    return NextResponse.next();
  }

  if (PUBLIC_PAGES.has(pathname) || pathname.startsWith("/bai-viet/")) return NextResponse.next();

  if (pathname.startsWith("/gv")) {
    if (!user) return NextResponse.redirect(new URL("/gv/dang-nhap", request.url));
    if (!isStaff(user.role)) return NextResponse.redirect(new URL("/", request.url));
    if (user.role === "TEACHER" && ADMIN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
      return NextResponse.redirect(new URL("/gv/khong-co-quyen", request.url));
    }
    return NextResponse.next();
  }

  if (!user) {
    const login = new URL("/dang-nhap", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  if (pathname === "/diem-danh") {
    if (user.role === "PARENT") return NextResponse.redirect(new URL("/chuyen-can", request.url));
    if (isStaff(user.role)) return NextResponse.redirect(new URL("/gv/diem-danh", request.url));
    if (user.role !== "STUDENT") return NextResponse.redirect(new URL("/", request.url));
  }
  if (pathname === "/lich-su-diem-danh") {
    if (user.role === "PARENT") return NextResponse.redirect(new URL("/chuyen-can", request.url));
    if (user.role !== "STUDENT") return NextResponse.redirect(new URL("/", request.url));
  }
  if (pathname === "/chuyen-can") {
    if (user.role === "STUDENT") return NextResponse.redirect(new URL("/lich-su-diem-danh", request.url));
    if (user.role !== "PARENT") return NextResponse.redirect(new URL("/", request.url));
  }
  if (pathname === "/lich-hoc" || pathname === "/thong-bao" || pathname === "/doi-mat-khau") {
    if (isStaff(user.role)) {
      const target = pathname === "/lich-hoc" ? "/gv/lich-day" : pathname === "/thong-bao" ? "/gv/thong-bao" : "/gv/doi-mat-khau";
      return NextResponse.redirect(new URL(target, request.url));
    }
    if (pathname === "/lich-hoc" && user.role !== "STUDENT" && user.role !== "PARENT") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|favicon.ico).*)"],
};
