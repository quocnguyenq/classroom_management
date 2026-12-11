import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { MainNav } from "@/components/nav";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { staffNav } from "@/lib/nav";
import { countUnread } from "@/lib/notify";
import { isStaff } from "@/lib/roles";
import { APP_VERSION, contactInfo } from "@/lib/site-meta";

async function StaffMenu({ userId, role }: { userId: string; role: "TEACHER" | "ADMIN" }) {
  let unread = 0;
  if (process.env.DATABASE_URL) {
    try {
      unread = await countUnread(getDb(), userId);
    } catch {
      unread = 0;
    }
  }
  return <MainNav onDark items={staffNav(role)} unread={unread} />;
}

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  if (!user || !isStaff(user.role)) redirect("/gv/dang-nhap");
  const dbReady = Boolean(process.env.DATABASE_URL);
  const contact = contactInfo();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-[#142c4c] text-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-3 md:flex-row md:items-center md:justify-between">
          <Link href="/gv" aria-label="AUREVIA Academy, về tổng quan"><Logo tone="light" /></Link>
          <Suspense fallback={<MainNav onDark items={staffNav(user.role)} />}>
            <StaffMenu userId={user.id} role={user.role} />
          </Suspense>
          <div className="flex items-center gap-3 text-sm">
            <span>{user.name}</span>
            <Link href="/gv/doi-mat-khau" className="font-semibold text-white/80 hover:text-[#f8b115]">Đổi mật khẩu</Link>
            <LogoutButton href="/gv/dang-nhap" />
          </div>
        </div>
      </header>
      {!dbReady ? (
        <p className="bg-[#f8ece8] px-4 py-2 text-center text-sm text-[#6d2424]">Chưa kết nối được cơ sở dữ liệu. Xem README để tạo Neon và điền DATABASE_URL.</p>
      ) : null}
      <main id="noi-dung" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="bg-[#142c4c] px-4 py-6 text-sm text-white/75">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 md:flex-row md:justify-between">
          <p>AUREVIA Academy · phiên bản {APP_VERSION}</p>
          <p>
            Hỗ trợ nội bộ: {contact.support} · <Link href="/quy-che-diem-danh" className="text-teal">Quy chế điểm danh</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
