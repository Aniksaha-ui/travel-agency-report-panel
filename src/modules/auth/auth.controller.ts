import { Request, Response } from "express";
import { UserService } from "../user/user.service.js";
import catchAsync from "../../utils/catchAsync.js";
import sendResponse from "../../utils/sendResponse.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { IUser } from "../user/user.types.js";
import { TResponse } from "../../types/index.js";
import { MESSAGES } from "../../constants/message.js";
import { TLoginPayload } from "./auth.types.js";
import { loginValidationSchema } from "./auth.validation.js";
import type { SignOptions } from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";

export const AuthController = {
  login: catchAsync(async (req: Request, res: Response) => {
    const { email, password }: TLoginPayload = req.body;
    if (!email || !password) {
      return sendResponse(res, {
        success: false,
        statusCode: 400,
        message: MESSAGES.EMAIL_PASSWORD_REQUIRED,
        data: null,
        error: "Missing credentials",
      } as TResponse<null>);
    }
    const user = await UserService.getUserByEmail(email);
    if (!user) {
      return sendResponse(res, {
        success: false,
        statusCode: 404,
        message: MESSAGES.USER_NOT_FOUND,
        data: null,
        error: MESSAGES.USER_NOT_FOUND,
      } as TResponse<null>);
    }
    const isPasswordMatch = user.password ? await bcrypt.compare(password, user.password) : false;
    if (!isPasswordMatch) {
      return sendResponse(res, {
        success: false,
        statusCode: 401,
        message: MESSAGES.INVALID_CREDENTIALS,
        data: null,
        error: MESSAGES.INVALID_CREDENTIALS,
      } as TResponse<null>);
    }
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      {
        expiresIn: JWT_EXPIRES_IN as SignOptions["expiresIn"],
      },
    );
    sendResponse(res, {
      success: true,
      message: MESSAGES.LOGIN_SUCCESS,
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          email_verified_at: user.email_verified_at,
          created_at: user.created_at,
          updated_at: user.updated_at,
        },
      },
    });
  }),
};
