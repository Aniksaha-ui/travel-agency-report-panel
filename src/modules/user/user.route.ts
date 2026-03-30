import { Router } from "express";
import { UserController } from "./user.controller.js";
import validateRequest from "../../middlewares/validateRequest.middleware.js";
import { UserValidation } from "./user.validation.js";
import authMiddleware from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/", validateRequest(UserValidation.createUserValidationSchema),UserController.createUser);
router.get("/", authMiddleware, UserController.getAllUsers);
router.get("/:id", authMiddleware, UserController.getUserProfile);
router.patch("/:id", authMiddleware, validateRequest(UserValidation.updateUserValidationSchema), UserController.updateUser);
router.delete("/:id", authMiddleware, UserController.deleteUser);

export default router;
