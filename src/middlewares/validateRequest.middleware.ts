import { NextFunction, Request, Response } from "express";
import * as yup from "yup";
import catchAsync from "../utils/catchAsync.js";

const validateRequest = (schema: any) => {
  return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (schema instanceof yup.ObjectSchema) {
        req.body = await schema.validate(req.body, { abortEarly: false, stripUnknown: true });
      } else if (typeof schema.parseAsync === "function") {
        const parsed = await schema.parseAsync({
          body: req.body,
          query: req.query,
          params: req.params,
          cookies: req.cookies,
        });

        if (parsed?.body !== undefined) {
          req.body = parsed.body;
        }

        if (parsed?.query !== undefined) {
          req.query = parsed.query;
        }

        if (parsed?.params !== undefined) {
          req.params = parsed.params;
        }

        if (parsed?.cookies !== undefined) {
          req.cookies = parsed.cookies;
        }
      } else {
        throw new Error("Unsupported validation schema");
      }
    } catch (error) {
      const nextError = error as Error & {
        statusCode?: number;
        code?: string;
        details?: unknown;
        issues?: unknown;
        errors?: unknown;
      };

      if (error instanceof yup.ValidationError || nextError.name === "ZodError") {
        nextError.statusCode = 400;
        nextError.code = "VALIDATION_ERROR";
        nextError.details = nextError.issues || nextError.errors || nextError.message;
      }

      throw nextError;
    }

    next();
  });
};

export default validateRequest;
