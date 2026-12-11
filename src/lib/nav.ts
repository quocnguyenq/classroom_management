import type { Role } from "@/lib/roles";

export function learnerNav(role: Role | null) {
  const items = [
    { href: "/", label: "Trang chủ" },
    { href: "/chuong-trinh", label: "Chương trình" },
    { href: "/lich-khai-giang", label: "Lịch khai giảng" },
    { href: "/bai-viet", label: "Bài viết" },
    { href: "/lien-he", label: "Liên hệ" },
  ];
  if (role === "STUDENT") {
    items.push(
      { href: "/lich-hoc", label: "Lịch học" },
      { href: "/diem-danh", label: "Điểm danh" },
      { href: "/lich-su-diem-danh", label: "Lịch sử điểm danh" },
      { href: "/thong-bao", label: "Thông báo" },
    );
  }
  if (role === "PARENT") {
    items.push(
      { href: "/lich-hoc", label: "Lịch học của con" },
      { href: "/chuyen-can", label: "Chuyên cần" },
      { href: "/thong-bao", label: "Thông báo" },
    );
  }
  return items;
}

export function staffNav(role: "TEACHER" | "ADMIN") {
  const items = [
    { href: "/gv", label: "Tổng quan" },
    { href: "/gv/lich-day", label: "Lịch dạy" },
    { href: "/gv/diem-danh", label: "Điểm danh" },
    { href: "/gv/hoc-vien", label: "Học viên của tôi" },
    { href: "/gv/thong-bao", label: "Thông báo" },
  ];
  if (role === "ADMIN") {
    items.push(
      { href: "/gv/lich-hoc", label: "Lịch học" },
      { href: "/gv/lop-hoc", label: "Lớp học" },
      { href: "/gv/giao-vien", label: "Giáo viên" },
      { href: "/gv/phong", label: "Phòng và Wi-Fi" },
      { href: "/gv/tai-khoan", label: "Tài khoản" },
      { href: "/gv/lich-su-thong-bao", label: "Lịch sử thông báo" },
    );
  }
  return items;
}

export const ADMIN_PREFIXES = [
  "/gv/lich-hoc",
  "/gv/lop-hoc",
  "/gv/giao-vien",
  "/gv/phong",
  "/gv/tai-khoan",
  "/gv/lich-su-thong-bao",
];
