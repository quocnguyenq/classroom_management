import { PageHeader } from "@/components/ui";

export const metadata = { title: "Quy chế điểm danh" };

export default function PolicyPage() {
  return (
    <>
      <PageHeader title="Quy chế điểm danh" lede="Áp dụng cho buổi học từ 60 phút trở lên. Giờ tính theo máy chủ, múi giờ Việt Nam." />
      <div className="max-w-2xl space-y-4 text-sm leading-7">
        <p>Cửa điểm danh mở trước giờ học 15 phút. Đến hết phút thứ 30 là có mặt. Sau phút 30 đến hết phút 45 là đi trễ. Sau phút 45, học viên không tự ghi có mặt nữa.</p>
        <p>Học viên cần đứng trong mạng của đúng phòng. Trang web không đọc tên Wi-Fi trên điện thoại. Máy trong phòng ký một mã sống 60 giây, và địa chỉ IP ra ngoài của lượt điểm danh phải trùng mạng phòng.</p>
        <p>Cuối buổi, ai còn chờ điểm danh được ghi vắng với lý do “Không điểm danh”. Buổi hủy hoặc đã dời lịch không bị ghi vắng và không tính vào tỷ lệ.</p>
        <p>Giáo viên của buổi được sửa mọi trạng thái trước khi khóa sổ 24 giờ sau giờ tan, bắt buộc có lý do. Sau thời điểm đó chỉ admin được sửa. Mọi lần sửa được lưu nhật ký.</p>
        <p>Phụ huynh xem chuyên cần của con đã liên kết. Phụ huynh không điểm danh hộ.</p>
      </div>
    </>
  );
}
