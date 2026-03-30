import { NextFunction, Request, Response } from "express";
import * as yup from "yup";
import catchAsync from "../utils/catchAsync.js";

const validateRequest = (schema: any) => {
  return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    // Support Yup and Zod
    if (schema instanceof yup.ObjectSchema) {
      await schema.validate(req.body, { abortEarly: false });
    } else if (typeof schema.parseAsync === "function") {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
        cookies: req.cookies,
      });
    } else {
      throw new Error("Unsupported validation schema");
    }
    next();
  });
};

export default validateRequest;
