import { Request, Response, NextFunction } from "express";
import logger from "../utils/logger.js";

export const errorMiddleware = (err: any, req: Request, res: Response, next: NextFunction) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  logger.error(message, {
    statusCode,
    message,
    stack: err.stack,
    error: err,
  });

  res.status(statusCode).json({
    success: false,
    message,
    data: null,
    meta: null,
    error: {
      code: err.code || "INTERNAL_SERVER_ERROR",
      details: err.details || message,
    },
  });
};
