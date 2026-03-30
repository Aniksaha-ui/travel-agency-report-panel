import { z } from "zod";
import { USER_ROLES } from "../../constants/index.js";

const createUserValidationSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    role: z.enum([USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.GUIDE]).optional(),
  }),
});

const updateUserValidationSchema = z.object({
  body: z.object({
    name: z.string().optional(),
    email: z.string().email().optional(),
    password: z.string().min(6).optional(),
    role: z.enum([USER_ROLES.ADMIN, USER_ROLES.USER, USER_ROLES.GUIDE]).optional(),
  }),
});

export const UserValidation = {
  createUserValidationSchema,
  updateUserValidationSchema,
};
