import { Response } from "express";
import { TResponse } from "../types/index.js";

const sendResponse = <T>(res: Response, data: TResponse<T>) => {
  res.status(data.statusCode || 200).json({
    success: data.success,
    message: data.message || "Operation successful",
    meta: data.meta || null,
    data: data.data ?? null,
    error: data.error || null,
  });
};

export default sendResponse;
