import type {
  ICurrentProfileResponse,
  ILoginRequest,
  ILoginResponse,
  ILogoutResponse,
  IRegisterRequest,
  IRegisterResponse,
} from "@src/types";
import apiClient from "@src/services/api-client";

export const login = async (payload: ILoginRequest): Promise<ILoginResponse> => {
  const { data } = await apiClient.post<ILoginResponse>("/auth/login", payload, {
    headers: {
      "Content-Type": "application/json",
    },
  });

  return data;
};

export const register = async (
  payload: IRegisterRequest
): Promise<IRegisterResponse> => {
  const { data } = await apiClient.post<IRegisterResponse>(
    "/auth/register",
    payload,
    {
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

  return data;
};

export const logout = async (): Promise<ILogoutResponse> => {
  const { data } = await apiClient.post<ILogoutResponse>("/auth/logout");

  return data;
};

export const getCurrentProfile = async (): Promise<ICurrentProfileResponse> => {
  const { data } = await apiClient.get<ICurrentProfileResponse>("/auth/me");

  return data;
};
