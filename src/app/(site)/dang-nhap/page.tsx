import { LoginForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Đăng nhập" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <PageHeader title="Đăng nhập học viên" lede="Dành cho học viên và phụ huynh. Giáo viên dùng cổng /gv/dang-nhap." />
      <LoginForm portal="student" nextPath={next} />
    </>
  );
}
