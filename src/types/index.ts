export type TMeta = {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
};

export type TResponse<T> = {
  success: boolean;
  statusCode?: number;
  message?: string;
  meta?: TMeta;
  data: T;
  error?: any;
};

export type TErrorResponse = {
  success: false;
  message: string;
  data: null;
  meta: null;
  error: {
    code: string;
    details: string;
  };
};
