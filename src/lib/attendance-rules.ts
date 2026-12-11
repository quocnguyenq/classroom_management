import { ATTENDANCE_LABEL } from "@/lib/labels";
import { formatHm, toSec } from "@/lib/time";

export const REASON_LATE_WINDOW = "Quá thời gian điểm danh";
export const REASON_NO_CHECKIN = "Không điểm danh";

export const MSG = {
  early: "Chưa đến thời gian điểm danh (chỉ mở trước buổi học 15 phút).",
  wrong: (ssid: string) => `Vui lòng kết nối Wi-Fi lớp học ${ssid} để điểm danh.`,
  closed: "Đã hết thời gian điểm danh của buổi học. Vui lòng liên hệ Giảng viên hoặc Admin để được hỗ trợ.",
  ended: "Buổi học đã kết thúc. Vui lòng liên hệ Giáo viên/Admin để xử lý.",
  notEnrolled: "Bạn không thuộc danh sách lớp của buổi học này.",
  inactive: "Buổi học đã hủy hoặc đã dời lịch. Không thể điểm danh.",
  ambiguous: "Có nhiều buổi đang mở điểm danh. Hãy chọn một buổi.",
  none: "Hiện không có buổi học nào đang mở điểm danh.",
  present: "Điểm danh thành công. Trạng thái: Có mặt.",
  late: "Điểm danh thành công. Trạng thái: Đi trễ.",
  agentDown: (ssid: string) =>
    `Không xác minh được Wi-Fi lớp học ${ssid}. Hãy nối đúng mạng phòng, tắt VPN, rồi thử lại. Nếu cả lớp không vào được, báo giáo viên điểm danh hộ.`,
  locked: "Buổi học đã khóa sổ điểm danh. Chỉ Admin được điều chỉnh.",
  forbidden: "Bạn không có quyền với buổi học này.",
};

export type AttStatus = "PENDING" | "PRESENT" | "LATE" | "ABSENT";
export type TimePhase = "early" | "present" | "late" | "closed" | "ended";

const MINUTE = 60;
const PRESENT_BEFORE = 15 * MINUTE;
const PRESENT_UNTIL = 30 * MINUTE;
const LATE_UNTIL = 45 * MINUTE;
export const MIN_SESSION_SEC = 60 * MINUTE;
export const LOCK_AFTER_SEC = 24 * 60 * MINUTE;

export function phase(nowSec: number, startSec: number, endSec: number): TimePhase {
  if (nowSec > endSec) return "ended";
  if (nowSec < startSec - PRESENT_BEFORE) return "early";
  if (nowSec <= startSec + PRESENT_UNTIL) return "present";
  if (nowSec <= startSec + LATE_UNTIL) return "late";
  return "closed";
}

export function phaseLabel(value: TimePhase) {
  switch (value) {
    case "early":
      return "Chưa mở cửa điểm danh";
    case "present":
      return "Đang trong cửa có mặt";
    case "late":
      return "Đang trong cửa đi trễ";
    case "closed":
      return "Đã hết cửa tự điểm danh";
    case "ended":
      return "Buổi đã kết thúc";
  }
}

export function lateMinutesFrom(nowSec: number, startSec: number) {
  return Math.ceil((nowSec - startSec) / MINUTE);
}

export function isLocked(nowSec: number, endSec: number) {
  return nowSec > endSec + LOCK_AFTER_SEC;
}

export type WriteOp = {
  status: "PRESENT" | "LATE" | "ABSENT";
  method: "WIFI" | "SYSTEM";
  checkedInAt: Date | null;
  lateMinutes: number | null;
  reason: string | null;
};

export type CheckDecision = {
  http: number;
  code: string;
  message: string;
  write: WriteOp | null;
};

export function decideCheckIn(input: {
  now: Date;
  start: Date;
  end: Date;
  current: AttStatus | null;
  tokenOk: boolean;
  enrolled: boolean;
  inactive: boolean;
  ssid: string;
  checkedInAt: Date | null;
}): CheckDecision {
  if (input.inactive) {
    return { http: 409, code: "ATT_SESSION_INACTIVE", message: MSG.inactive, write: null };
  }
  if (!input.enrolled) {
    return { http: 409, code: "ATT_NOT_ENROLLED", message: MSG.notEnrolled, write: null };
  }

  const nowSec = toSec(input.now);
  const startSec = toSec(input.start);
  const endSec = toSec(input.end);
  const current = input.current ?? "PENDING";
  const window = phase(nowSec, startSec, endSec);

  if (current === "PRESENT" || current === "LATE") {
    const when = input.checkedInAt ? formatHm(input.checkedInAt) : "--:--";
    return {
      http: 200,
      code: "ATT_ALREADY",
      message: `Bạn đã điểm danh lúc ${when} với trạng thái ${ATTENDANCE_LABEL[current]}.`,
      write: null,
    };
  }

  if (current === "ABSENT") {
    if (window === "ended") {
      return { http: 409, code: "ATT_ENDED", message: MSG.ended, write: null };
    }
    return { http: 409, code: "ATT_CLOSED", message: MSG.closed, write: null };
  }

  if (window === "ended") {
    return { http: 409, code: "ATT_ENDED", message: MSG.ended, write: null };
  }

  if (window === "closed") {
    return {
      http: 409,
      code: "ATT_CLOSED",
      message: MSG.closed,
      write: {
        status: "ABSENT",
        method: "SYSTEM",
        checkedInAt: null,
        lateMinutes: null,
        reason: REASON_LATE_WINDOW,
      },
    };
  }

  if (!input.tokenOk) {
    return { http: 409, code: "ATT_WRONG_NETWORK", message: MSG.wrong(input.ssid), write: null };
  }

  if (window === "early") {
    return { http: 409, code: "ATT_EARLY", message: MSG.early, write: null };
  }

  if (window === "present") {
    return {
      http: 200,
      code: "OK",
      message: MSG.present,
      write: {
        status: "PRESENT",
        method: "WIFI",
        checkedInAt: input.now,
        lateMinutes: null,
        reason: null,
      },
    };
  }

  return {
    http: 200,
    code: "OK",
    message: MSG.late,
    write: {
      status: "LATE",
      method: "WIFI",
      checkedInAt: input.now,
      lateMinutes: lateMinutesFrom(nowSec, startSec),
      reason: null,
    },
  };
}

export function validateManualEdit(input: {
  nowSec: number;
  startSec: number;
  endSec: number;
  isAdmin: boolean;
  status: string;
  reason: string;
  lateMinutes: number | null;
}): { ok: true; status: "PRESENT" | "LATE" | "ABSENT"; lateMinutes: number | null; reason: string } | { ok: false; code: string; message: string } {
  if (!input.isAdmin && isLocked(input.nowSec, input.endSec)) {
    return { ok: false, code: "ATT_LOCKED", message: MSG.locked };
  }
  if (input.status !== "PRESENT" && input.status !== "LATE" && input.status !== "ABSENT") {
    return { ok: false, code: "VALIDATION", message: "Trạng thái không hợp lệ." };
  }
  const reason = input.reason.trim();
  if (reason.length < 10 || reason.length > 500) {
    return { ok: false, code: "VALIDATION", message: "Lý do cần từ 10 đến 500 ký tự." };
  }
  const duration = Math.max(1, Math.floor((input.endSec - input.startSec) / MINUTE));
  if (input.status === "LATE") {
    const minutes = input.lateMinutes;
    if (minutes == null || !Number.isInteger(minutes) || minutes < 1 || minutes > duration) {
      return {
        ok: false,
        code: "VALIDATION",
        message: `Số phút đi trễ phải là số nguyên từ 1 đến ${duration}.`,
      };
    }
    return { ok: true, status: "LATE", lateMinutes: minutes, reason };
  }
  return { ok: true, status: input.status, lateMinutes: null, reason };
}

export function attendanceRate(statuses: AttStatus[]) {
  if (statuses.length === 0) return null;
  const good = statuses.filter((status) => status === "PRESENT" || status === "LATE").length;
  return Math.round((good / statuses.length) * 1000) / 10;
}

export function finalizeTransition(status: AttStatus) {
  if (status !== "PENDING") return { changed: false as const, status };
  return { changed: true as const, status: "ABSENT" as const, reason: REASON_NO_CHECKIN };
}
