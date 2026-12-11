import { PasswordForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Đổi mật khẩu" };

export default function PasswordPage() {
  return (
    <>
      <PageHeader title="Đổi mật khẩu" lede="Đổi mật khẩu đăng nhập của tài khoản này." />
      <PasswordForm />
    </>
  );
}
