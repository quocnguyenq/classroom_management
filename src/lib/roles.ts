export const ROLES = ["STUDENT", "PARENT", "TEACHER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function isStaff(role: Role) {
  return role === "TEACHER" || role === "ADMIN";
}
