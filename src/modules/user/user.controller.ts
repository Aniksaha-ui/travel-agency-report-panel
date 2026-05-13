import { Request, Response } from "express";
import { UserService } from "./user.service.js";
import catchAsync from "../../utils/catchAsync.js";
import sendResponse from "../../utils/sendResponse.js";
import { IUser } from "./user.types.js";
import { MESSAGES } from "../../constants/message.js";

export const UserController = {
  createUser: catchAsync(async (req: Request, res: Response) => {
    const result: IUser = await UserService.createUser(req.body);
    sendResponse(res, {
      success: true,
      statusCode: 201,
      message: MESSAGES.USER_CREATED,
      data: result,
    });
  }),

  getAllUsers: catchAsync(async (req: Request, res: Response) => {
    const result = await UserService.getAllUsers(req.query);
    sendResponse(res, {
      success: true,
      message: MESSAGES.USERS_FETCHED,
      meta: result.meta,
      data: result.data,
    });
  }),

  getUserProfile: catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const result = await UserService.getUserById(Number(id));
    sendResponse(res, {
      success: true,
      message: MESSAGES.USER_PROFILE_FETCHED,
      data: result,
    });
  }),

  updateUser: catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const result = await UserService.updateUser(Number(id), req.body);
    sendResponse(res, {
      success: true,
      message: MESSAGES.USER_UPDATED,
      data: result,
    });
  }),

  deleteUser: catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    await UserService.deleteUser(Number(id));
    sendResponse(res, {
      success: true,
      message: MESSAGES.USER_DELETED,
      data: null,
    });
  }),
};
