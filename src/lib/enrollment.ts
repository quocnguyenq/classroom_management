export function enrollmentActiveAt(activeFrom: Date, activeTo: Date | null, at: Date) {
  if (activeFrom.getTime() > at.getTime()) return false;
  if (activeTo && activeTo.getTime() <= at.getTime()) return false;
  return true;
}

/** Còn ghi danh đến lúc buổi kết thúc thì mới vào mẫu số và job chốt vắng. */
export function enrollmentCountsForSession(activeFrom: Date, activeTo: Date | null, end: Date) {
  if (activeFrom.getTime() > end.getTime()) return false;
  if (activeTo && activeTo.getTime() < end.getTime()) return false;
  return true;
}
