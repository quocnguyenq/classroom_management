import Link from "next/link";
import { LoginForm } from "@/components/forms";
import { Logo } from "@/components/logo";

export const metadata = { title: "Đăng nhập giáo viên" };

export default function StaffLoginPage() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <Link href="/gv" className="mb-8" aria-label="AUREVIA Academy"><Logo /></Link>
      <h1 className="font-serif text-3xl">Cổng giáo viên</h1>
      <p className="mb-6 mt-2 text-sm text-muted">Giáo viên và admin. Học viên đăng nhập ở trang chủ.</p>
      <LoginForm portal="staff" />
    </div>
  );
}
