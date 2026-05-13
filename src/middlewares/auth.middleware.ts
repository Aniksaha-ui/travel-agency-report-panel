import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import sendResponse from "../utils/sendResponse.js";
import { TResponse } from "../types/index.js";

const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret";

const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return sendResponse(res, {
      success: false,
      statusCode: 401,
      message: "Unauthorized: No token provided",
      data: null,
      error: "No token",
    } as TResponse<null>);
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    (req as any).user = decoded;
    next();
  } catch (err) {
    return sendResponse(res, {
      success: false,
      statusCode: 401,
      message: "Unauthorized: Invalid token",
      data: null,
      error: "Invalid token",
    } as TResponse<null>);
  }
};

export default authMiddleware;
