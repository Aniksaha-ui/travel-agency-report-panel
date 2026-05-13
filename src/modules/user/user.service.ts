import { prisma } from "../../prisma/prisma.client.js";
import { USER_ROLES } from "../../constants/index.js";
import { IUser, TUserCreate, TUserUpdate } from "./user.types.js";
import bcrypt from "bcryptjs";
import { MESSAGES } from "../../constants/message.js";
import serializeData from "../../utils/serializeData.js";

export type TUserQuery = {
  page?: number;
  limit?: number;
  search?: string;
};

const buildHttpError = (statusCode: number, message: string, code: string) => {
  const error = new Error(message) as Error & {
    statusCode: number;
    code: string;
  };

  error.statusCode = statusCode;
  error.code = code;

  return error;
};

const toPublicUser = (user: Record<string, unknown>) => {
  const { password: _password, remember_token: _rememberToken, ...safeUser } = user;
  return serializeData(safeUser) as unknown as IUser;
};

export const UserService = {
  createUser: async (data: TUserCreate): Promise<IUser> => {
    const existingUser = await prisma.users.findUnique({
      where: { email: data.email },
      select: { id: true },
    });

    if (existingUser) {
      throw buildHttpError(409, MESSAGES.EMAIL_ALREADY_EXISTS, "EMAIL_ALREADY_EXISTS");
    }

    const hashedPassword = await bcrypt.hash(data.password || "password123", 10);
    const user = await prisma.users.create({
      data: {
        ...data,
        password: hashedPassword,
        role: data.role || USER_ROLES.USER,
      } as any,
    });
    return toPublicUser(user);
  },

  getAllUsers: async (query: TUserQuery) => {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where = query.search
      ? {
          OR: [
            { name: { contains: query.search } },
            { email: { contains: query.search } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      prisma.users.findMany({
        where,
        skip,
        take: limit,
        orderBy: { created_at: "desc" },
      }),
      prisma.users.count({ where }),
    ]);

    const totalPage = Math.ceil(total / limit);

    return {
      meta: {
        page,
        limit,
        total,
        totalPage,
      },
      data: users.map((user) => toPublicUser(user)),
    };
  },

  getUserById: async (id: number): Promise<IUser> => {
    const user = await prisma.users.findUnique({
      where: { id: BigInt(id) },
    });
    if (!user) {
      throw buildHttpError(404, MESSAGES.USER_NOT_FOUND, "NOT_FOUND");
    }
    return toPublicUser(user);
  },

  getUserByEmail: async (email: string): Promise<IUser | null> => {
    const user = await prisma.users.findUnique({
      where: { email },
    });
    if (!user) return null;
    return serializeData(user) as unknown as IUser;
  },

  updateUser: async (id: number, data: TUserUpdate): Promise<IUser> => {
    await UserService.getUserById(id);

    const payload: TUserUpdate = { ...data };

    if (payload.email) {
      const existingUser = await prisma.users.findUnique({
        where: { email: payload.email },
        select: { id: true },
      });

      if (existingUser && Number(existingUser.id) !== id) {
        throw buildHttpError(409, MESSAGES.EMAIL_ALREADY_EXISTS, "EMAIL_ALREADY_EXISTS");
      }
    }

    if (payload.password) {
      payload.password = await bcrypt.hash(payload.password, 10);
    }

    const user = await prisma.users.update({
      where: { id: BigInt(id) },
      data: {
        ...payload,
      } as any,
    });
    return toPublicUser(user);
  },

  deleteUser: async (id: number): Promise<void> => {
    await UserService.getUserById(id);

    await prisma.users.delete({
      where: { id: BigInt(id) },
    });
  },
};
