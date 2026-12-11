import { describe, expect, it } from "vitest";
import {
  attendanceRate,
  decideCheckIn,
  finalizeTransition,
  lateMinutesFrom,
  phase,
  validateManualEdit,
} from "@/lib/attendance-rules";
import { toSec } from "@/lib/time";

const start = new Date("2026-12-11T08:00:00+07:00");
const end = new Date(start.getTime() + 90 * 60 * 1000);

function at(secondsFromStart: number) {
  return new Date(start.getTime() + secondsFromStart * 1000);
}

function decide(secondsFromStart: number, extra: Partial<Parameters<typeof decideCheckIn>[0]> = {}) {
  return decideCheckIn({
    now: at(secondsFromStart),
    start,
    end,
    current: "PENDING",
    tokenOk: true,
    enrolled: true,
    inactive: false,
    ssid: "AUREVIA-MAPLE",
    checkedInAt: null,
    ...extra,
  });
}

describe("TS_ATT_01 cửa giờ", () => {
  it("mở cửa đúng S-15 và vẫn là có mặt", () => {
    const result = decide(-15 * 60);
    expect(result.code).toBe("OK");
    expect(result.write?.status).toBe("PRESENT");
    expect(phase(toSec(at(-15 * 60)), toSec(start), toSec(end))).toBe("present");
  });

  it("từ chối trước cửa 1 giây", () => {
    const result = decide(-15 * 60 - 1);
    expect(result.code).toBe("ATT_EARLY");
    expect(result.write).toBeNull();
    expect(result.message).toContain("15 phút");
  });

  it("S+30:00 vẫn có mặt, S+30:01 là đi trễ 31 phút", () => {
    expect(decide(30 * 60).write?.status).toBe("PRESENT");
    const late = decide(30 * 60 + 1);
    expect(late.write?.status).toBe("LATE");
    expect(late.write?.lateMinutes).toBe(31);
    expect(lateMinutesFrom(toSec(at(30 * 60 + 1)), toSec(start))).toBe(31);
  });

  it("S+45:00 vẫn đi trễ 45 phút, S+45:01 ghi vắng quá giờ", () => {
    const stillLate = decide(45 * 60);
    expect(stillLate.write?.status).toBe("LATE");
    expect(stillLate.write?.lateMinutes).toBe(45);
    const closed = decide(45 * 60 + 1);
    expect(closed.code).toBe("ATT_CLOSED");
    expect(closed.write).toMatchObject({ status: "ABSENT", method: "SYSTEM", reason: "Quá thời gian điểm danh" });
  });

  it("sau giờ kết thúc không ghi", () => {
    const result = decide(90 * 60 + 1);
    expect(result.code).toBe("ATT_ENDED");
    expect(result.write).toBeNull();
  });

  it("bấm lại không đổi trạng thái đã có", () => {
    const result = decide(10 * 60, { current: "PRESENT", checkedInAt: at(5 * 60) });
    expect(result.http).toBe(200);
    expect(result.code).toBe("ATT_ALREADY");
    expect(result.write).toBeNull();
    expect(result.message).toContain("Có mặt");
  });
});

describe("TS_ATT_02 mạng và quá giờ", () => {
  it("sai mạng trước phút 45 không ghi vắng", () => {
    const result = decide(10 * 60, { tokenOk: false });
    expect(result.code).toBe("ATT_WRONG_NETWORK");
    expect(result.write).toBeNull();
    expect(result.message).toContain("AUREVIA-MAPLE");
  });

  it("sai mạng sau phút 45 vẫn ghi vắng quá giờ", () => {
    const result = decide(50 * 60, { tokenOk: false });
    expect(result.code).toBe("ATT_CLOSED");
    expect(result.write?.reason).toBe("Quá thời gian điểm danh");
  });
});

describe("máy trạng thái và khóa sổ", () => {
  it("đã vắng thì học viên không tự nâng", () => {
    expect(decide(20 * 60, { current: "ABSENT" }).code).toBe("ATT_CLOSED");
    expect(decide(100 * 60, { current: "ABSENT" }).code).toBe("ATT_ENDED");
  });

  it("buổi hủy hoặc không ghi danh thì không ghi", () => {
    expect(decide(0, { inactive: true }).code).toBe("ATT_SESSION_INACTIVE");
    expect(decide(0, { enrolled: false }).code).toBe("ATT_NOT_ENROLLED");
  });

  it("job chỉ đổi PENDING", () => {
    expect(finalizeTransition("PENDING")).toMatchObject({ changed: true, reason: "Không điểm danh" });
    expect(finalizeTransition("PRESENT").changed).toBe(false);
    expect(finalizeTransition("LATE").changed).toBe(false);
    expect(finalizeTransition("ABSENT").changed).toBe(false);
  });

  it("giáo viên bị khóa sau E+24 giờ, admin vẫn sửa", () => {
    const endSec = toSec(end);
    const lockedAt = endSec + 24 * 60 * 60 + 1;
    const teacher = validateManualEdit({
      nowSec: lockedAt,
      startSec: toSec(start),
      endSec,
      isAdmin: false,
      status: "PRESENT",
      reason: "Học viên có mặt, máy lớp hỏng",
      lateMinutes: null,
    });
    expect(teacher.ok).toBe(false);
    if (!teacher.ok) expect(teacher.code).toBe("ATT_LOCKED");
    const admin = validateManualEdit({
      nowSec: lockedAt,
      startSec: toSec(start),
      endSec,
      isAdmin: true,
      status: "LATE",
      reason: "Vào lớp phút thứ 50",
      lateMinutes: 50,
    });
    expect(admin.ok).toBe(true);
  });

  it("lý do thủ công 10–500 ký tự và phút đi trễ trong độ dài buổi", () => {
    const bad = validateManualEdit({
      nowSec: toSec(start),
      startSec: toSec(start),
      endSec: toSec(end),
      isAdmin: true,
      status: "LATE",
      reason: "ngắn",
      lateMinutes: 10,
    });
    expect(bad.ok).toBe(false);
    const over = validateManualEdit({
      nowSec: toSec(start),
      startSec: toSec(start),
      endSec: toSec(end),
      isAdmin: true,
      status: "LATE",
      reason: "Ghi đi trễ theo xác nhận giáo viên",
      lateMinutes: 200,
    });
    expect(over.ok).toBe(false);
  });

  it("tỷ lệ một chữ số thập phân", () => {
    expect(attendanceRate([])).toBeNull();
    expect(attendanceRate(["PRESENT", "ABSENT"])).toBe(50);
    expect(attendanceRate(["PRESENT", "LATE", "ABSENT"])).toBe(66.7);
  });
});
