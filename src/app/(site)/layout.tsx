import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { MainNav } from "@/components/nav";
import { posts, programs } from "@/content/site";
import { getDb } from "@/lib/db/client";
import { learnerNav } from "@/lib/nav";
import { countUnread } from "@/lib/notify";
import { getSession } from "@/lib/auth";
import { isStaff } from "@/lib/roles";
import { contactInfo } from "@/lib/site-meta";
import type { Role } from "@/lib/roles";

async function LearnerMenu({ userId, role }: { userId?: string; role: Role | null }) {
  let unread = 0;
  if (userId && process.env.DATABASE_URL) {
    try {
      unread = await countUnread(getDb(), userId);
    } catch {
      unread = 0;
    }
  }
  return <MainNav onDark items={learnerNav(role)} unread={unread} />;
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  const learner = user && (user.role === "STUDENT" || user.role === "PARENT") ? user : null;
  const dbReady = Boolean(process.env.DATABASE_URL);
  const contact = contactInfo();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-[#142c4c] text-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-3 md:flex-row md:items-center md:justify-between">
          <Link href="/" aria-label="AUREVIA Academy, về trang chủ"><Logo tone="light" /></Link>
          <Suspense fallback={<MainNav onDark items={learnerNav(learner?.role ?? null)} />}>
            <LearnerMenu userId={learner?.id} role={learner?.role ?? null} />
          </Suspense>
          {learner ? (
            <div className="flex items-center gap-3 text-sm">
              <span>{learner.name}</span>
              <Link href="/doi-mat-khau" className="font-semibold text-white/80 hover:text-[#f8b115]">Đổi mật khẩu</Link>
              <LogoutButton href="/dang-nhap" />
            </div>
          ) : user && isStaff(user.role) ? (
            <Link href="/gv" className="text-sm font-bold text-[#f8b115]">Vào cổng giáo viên</Link>
          ) : (
            <Link href="/dang-nhap" className="rounded-lg bg-[#f8b115] px-4 py-2 text-base font-bold text-[#142c4c] transition hover:-translate-y-0.5">Đăng nhập</Link>
          )}
        </div>
      </header>
      {!dbReady ? (
        <p className="bg-[#f8ece8] px-4 py-2 text-center text-sm text-[#6d2424]">Chưa kết nối được cơ sở dữ liệu. Xem README để tạo Neon và điền DATABASE_URL.</p>
      ) : null}
      <main id="noi-dung" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="bg-[#142c4c] text-white">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
          <section>
            <h2 className="text-sm font-bold text-[#f8b115]">Liên hệ</h2>
            <p className="mt-2 text-sm text-white/75">{contact.address || "Địa chỉ sẽ được cập nhật khi trung tâm khai trương."}</p>
            <p className="text-sm text-white/75">{contact.phone || "Điện thoại sẽ được cập nhật khi vận hành."}</p>
            <p className="text-sm text-white/75">{contact.email || "Email sẽ được cập nhật khi vận hành."}</p>
          </section>
          <section>
            <h2 className="text-sm font-bold text-[#f8b115]">Bài viết</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {posts.map((post) => (
                <li key={post.slug}><Link href={`/bai-viet/${post.slug}`} className="text-white/80 hover:text-[#f8b115]">{post.title}</Link></li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-sm font-bold text-[#f8b115]">Chương trình</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {programs.map((program) => (
                <li key={program.code}><Link href="/chuong-trinh" className="text-white/80 hover:text-[#f8b115]">{program.name}</Link></li>
              ))}
            </ul>
          </section>
        </div>
        <p className="px-4 pb-6 text-center text-sm text-white/60">AUREVIA Academy</p>
      </footer>
    </div>
  );
}
