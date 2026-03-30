export const STATUS = {
  ACTIVE: 1,
  INACTIVE: 0,
} as const;

export const USER_ROLES = {
  ADMIN: "admin",
  USER: "user",
  GUIDE: "guide",
} as const;

export const INTERNAL_SERVER_ERROR = "Internal Server Error";