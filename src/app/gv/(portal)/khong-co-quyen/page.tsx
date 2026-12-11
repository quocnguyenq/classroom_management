import { Alert, PageHeader } from "@/components/ui";

export const metadata = { title: "Không có quyền" };

export default function ForbiddenPage() {
  return (
    <>
      <PageHeader title="Không có quyền" />
      <Alert kind="error">Mục này chỉ dành cho admin.</Alert>
    </>
  );
}
