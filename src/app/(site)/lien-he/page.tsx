import { ContactForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { contactInfo } from "@/lib/site-meta";

export const metadata = { title: "Liên hệ" };

export default function ContactPage() {
  const contact = contactInfo();
  return (
    <>
      <PageHeader title="Liên hệ" lede="Gửi câu hỏi về lớp, lịch khai giảng hoặc tài khoản phụ huynh." />
      <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr]">
        <div className="text-sm text-muted">
          <p>{contact.address || "Địa chỉ sẽ được cập nhật khi trung tâm khai trương."}</p>
          <p className="mt-2">{contact.phone || "Điện thoại sẽ được cập nhật khi vận hành."}</p>
          <p className="mt-2">{contact.email || "Email sẽ được cập nhật khi vận hành."}</p>
        </div>
        <ContactForm />
      </div>
    </>
  );
}
