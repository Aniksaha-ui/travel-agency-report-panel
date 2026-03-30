export interface IUser {
  id: number;
  name: string;
  email: string;
  password?: string;
  role: string;
  email_verified_at?: Date | null;
  remember_token?: string | null;
  created_at?: Date | null;
  updated_at?: Date | null;
}

export type TUserCreate = Omit<IUser, "id" | "created_at" | "updated_at">;
export type TUserUpdate = Partial<TUserCreate>;
