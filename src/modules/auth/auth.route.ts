import { Router } from "express";
import { AuthController } from "./auth.controller.js";
import validateRequest from "../../middlewares/validateRequest.middleware.js";
import { loginValidationSchema } from "./auth.validation.js";

const router = Router();

router.post("/login", validateRequest(loginValidationSchema), AuthController.login);

export default router;
