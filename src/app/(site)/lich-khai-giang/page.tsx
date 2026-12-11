import { PageHeader } from "@/components/ui";
import { intakes } from "@/content/site";

export const metadata = { title: "Lịch khai giảng" };

export default function IntakePage() {
  return (
    <>
      <PageHeader title="Lịch khai giảng" lede="Các mốc dưới đây là lịch mở lớp. Lịch học của từng học viên nằm trong trang sau khi đăng nhập." />
      <ul className="divide-y divide-line rounded-xl border border-line bg-card">
        {intakes.map((item) => (
          <li key={item.program} className="px-4 py-4">
            <h2 className="font-serif text-xl">{item.program}</h2>
            <p className="mt-1 text-sm text-muted">{item.when} · {item.seats}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
