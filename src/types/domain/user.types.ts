import type { IApiResponse } from "./api.types";

export type IUserListOrder = "ASC" | "DESC";

export interface IUserListQuery {
  order?: IUserListOrder;
  page?: number;
  take?: number;
}

export interface IUserListMeta {
  page: number;
  take: number;
  itemCount: number;
  pageCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface IUserListItem {
  id: string;
  createdAt: string;
  updatedAt: string;
  role: string;
  email: string;
}

export type IUserListResponse = IApiResponse<IUserListItem[]> & {
  meta: IUserListMeta;
};
