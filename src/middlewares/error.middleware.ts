import { Request, Response, NextFunction } from "express";
import logger from "../utils/logger.js";
import sendResponse from "../utils/sendResponse.js";

export const errorMiddleware = (err: any, req: Request, res: Response, next: NextFunction) => {
  const derivedStatusCode
    = err?.statusCode
    || (err?.name === "ZodError" || err?.name === "ValidationError" ? 400 : 500);
  const statusCode = derivedStatusCode;
  const message = err.message || "Internal Server Error";

  logger.error(message, {
    statusCode,
    message,
    stack: err.stack,
    error: err,
  });

  sendResponse(res, {
    success: false,
    statusCode,
    message,
    data: null,
    meta: undefined,
    error: {
      code: err.code || "INTERNAL_SERVER_ERROR",
      details: err.details || err.issues || err.errors || message,
    },
  });
};
