import { prisma } from "../../prisma/prisma.client.js";
import { USER_ROLES } from "../../constants/index.js";
import { IUser, TUserCreate, TUserUpdate } from "./user.types.js";

export type TUserQuery = {
  page?: number;
  limit?: number;
  search?: string;
};

export const UserService = {
  createUser: async (data: TUserCreate): Promise<IUser> => {
    const user = await prisma.users.create({
      data: {
        ...data,
        password: data.password || "password123",
        role: data.role || USER_ROLES.USER,
      } as any,
    });
    return { ...user, id: Number(user.id) } as IUser;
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
      data: users.map((u) => ({ ...u, id: Number(u.id) })) as IUser[],
    };
  },

  getUserById: async (id: number): Promise<IUser> => {
    const user = await prisma.users.findUnique({
      where: { id: BigInt(id) },
    });
    if (!user) {
      const error = new Error("User not found") as any;
      error.statusCode = 404;
      error.code = "NOT_FOUND";
      throw error;
    }
    return { ...user, id: Number(user.id) } as IUser;
  },

  getUserByEmail: async (email: string): Promise<IUser | null> => {
    const user = await prisma.users.findUnique({
      where: { email },
    });
    if (!user) return null;
    return { ...user, id: Number(user.id) } as IUser;
  },

  updateUser: async (id: number, data: TUserUpdate): Promise<IUser> => {
    await UserService.getUserById(id);

    const user = await prisma.users.update({
      where: { id: BigInt(id) },
      data: {
        ...data,
      } as any,
    });
    return { ...user, id: Number(user.id) } as IUser;
  },

  deleteUser: async (id: number): Promise<void> => {
    await UserService.getUserById(id);

    await prisma.users.delete({
      where: { id: BigInt(id) },
    });
  },
};
