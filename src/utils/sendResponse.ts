import { Response } from "express";
import { TResponse } from "../types/index.js";
import serializeData from "./serializeData.js";

const sendResponse = <T>(res: Response, data: TResponse<T>) => {
  res.status(data.statusCode || 200).json({
    success: data.success,
    message: data.message || "Operation successful",
    meta: data.meta ? serializeData(data.meta) : null,
    data: serializeData(data.data ?? null),
    error: data.error ? serializeData(data.error) : null,
  });
};

export default sendResponse;
