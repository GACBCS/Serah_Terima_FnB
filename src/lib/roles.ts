import type { Role } from "@/db/schema";

export const ALL_ROLES: Role[] = [
  "admin",
  "fnb_staff",
  "hnc",
  "head_ga",
  "security",
  "cook",
  "cook_helper",
];

/** Role yang boleh memverifikasi penerimaan dan melihat laporan. */
export const SUPERVISOR_ROLES: Role[] = ["admin", "fnb_staff", "hnc", "head_ga"];

export const isSupervisor = (role: Role) => SUPERVISOR_ROLES.includes(role);
export const isAdmin = (role: Role) => role === "admin";
