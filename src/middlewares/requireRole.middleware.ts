import { NextFunction, Request, Response } from "express";
import sendResponse from "../utils/sendResponse.js";

const requireRole = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as Request & { user?: { role?: string } }).user;

    if (!user?.role || !roles.includes(user.role)) {
      return sendResponse(res, {
        success: false,
        statusCode: 403,
        message: "Forbidden: You do not have permission to access this resource",
        data: null,
        error: "FORBIDDEN",
      });
    }

    next();
  };
};

export default requireRole;
