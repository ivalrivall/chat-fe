import type { IUserListQuery, IUserListResponse } from "@src/types";
import apiClient from "@src/services/api-client";

export const getUsers = async (
  query: IUserListQuery = {},
): Promise<IUserListResponse> => {
  const { data } = await apiClient.get<IUserListResponse>("/users", {
    params: {
      order: query.order || "ASC",
      page: query.page || 1,
      take: query.take || 10,
    },
  });

  return data;
};
