import type { Role } from "@/lib/roles";

export const ATTENDANCE_LABEL = {
  PENDING: "Chờ điểm danh",
  PRESENT: "Có mặt",
  LATE: "Đi trễ",
  ABSENT: "Vắng",
} as const;

export const METHOD_LABEL = {
  WIFI: "Wi-Fi",
  MANUAL: "Thủ công",
  SYSTEM: "Hệ thống",
} as const;

export const ROLE_LABEL: Record<Role, string> = {
  STUDENT: "Học viên",
  PARENT: "Phụ huynh",
  TEACHER: "Giáo viên",
  ADMIN: "Admin",
};

export type StoredSessionStatus = "SCHEDULED" | "IN_PROGRESS" | "DONE" | "CANCELLED" | "RESCHEDULED";

export function sessionDisplayStatus(status: StoredSessionStatus, start: Date, end: Date, now = new Date()) {
  if (status === "CANCELLED") return "Hủy";
  if (status === "RESCHEDULED") return "Đã dời lịch";
  if (status === "DONE") return "Hoàn tất";
  if (now < start) return "Đã lên lịch";
  if (now <= end) return "Đang diễn ra";
  return "Đã qua giờ";
}
