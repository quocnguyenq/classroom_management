import { BUSINESS_TZ, todayInput } from "@/lib/time";

const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

const DAY_LABEL = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function vnMinutes(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

export function inWeek(day: string, start: string, end: string) {
  return day >= start && day <= end;
}

export function addVnDays(ymd: string, days: number) {
  const date = new Date(`${ymd}T12:00:00+07:00`);
  return todayInput(new Date(date.getTime() + days * 86_400_000));
}

export function mondayOf(ymd: string) {
  const date = new Date(`${ymd}T12:00:00+07:00`);
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: BUSINESS_TZ, weekday: "short" }).format(date);
  return addVnDays(ymd, -(WEEKDAY_INDEX[weekday] ?? 0));
}

export function weekRange(anchor?: string, now = new Date()) {
  const today = todayInput(now);
  const valid = anchor && /^\d{4}-\d{2}-\d{2}$/.test(anchor) ? anchor : today;
  const start = mondayOf(valid);
  const days = Array.from({ length: 7 }, (_, index) => addVnDays(start, index));
  return { start, end: days[6], days, today };
}

export function dayHeading(ymd: string, index: number) {
  const [, month, day] = ymd.split("-");
  return `${DAY_LABEL[index]} ${Number(day)}/${Number(month)}`;
}

export function weekTitle(start: string, end: string) {
  const [startYear, startMonth, startDay] = start.split("-").map(Number);
  const [endYear, endMonth, endDay] = end.split("-").map(Number);
  if (startYear === endYear && startMonth === endMonth) return `${startDay}–${endDay}/${startMonth}/${startYear}`;
  if (startYear === endYear) return `${startDay}/${startMonth} – ${endDay}/${endMonth}/${startYear}`;
  return `${startDay}/${startMonth}/${startYear} – ${endDay}/${endMonth}/${endYear}`;
}

export function weekHref(path: string, weekStart: string, extra?: Record<string, string | undefined>) {
  const params = new URLSearchParams();
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      if (value) params.set(key, value);
    }
  }
  params.set("tuan", weekStart);
  return `${path}?${params.toString()}`;
}

/** ISO có offset +07:00, nên giờ trong chuỗi chính là giờ Việt Nam. */
export function spanFromIso(startIso: string, endIso: string) {
  const day = startIso.slice(0, 10);
  const startMin = Number(startIso.slice(11, 13)) * 60 + Number(startIso.slice(14, 16));
  let endMin = Number(endIso.slice(11, 13)) * 60 + Number(endIso.slice(14, 16));
  if (endIso.slice(0, 10) > day) endMin = 24 * 60;
  if (endMin <= startMin) endMin = startMin + 60;
  return {
    day,
    startMin,
    endMin,
    timeLabel: `${startIso.slice(11, 16)}–${endIso.slice(11, 16)}`,
  };
}
