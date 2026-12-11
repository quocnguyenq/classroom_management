export class ServiceError extends Error {
  constructor(
    public code: string,
    message: string,
    public http = 400,
    public field?: string,
  ) {
    super(message);
  }
}

export function isUniqueViolation(error: unknown) {
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    if ("code" in current && (current as { code?: string }).code === "23505") return true;
    current = "cause" in current ? (current as { cause?: unknown }).cause : undefined;
  }
  return false;
}
