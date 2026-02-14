import type { IApiResponse } from "./api.types";

export interface ILoginRequest {
  email: string;
  password: string;
}

export interface IRegisterRequest {
  email: string;
  password: string;
}

export interface IAuthUser {
  id: string;
  createdAt: string;
  updatedAt: string;
  role: string;
  email: string;
}

export interface IAccessTokenPayload {
  expiresIn: number;
  token: string;
}

export interface ILoginPayload {
  user: IAuthUser;
  accessToken: IAccessTokenPayload;
}

export interface ILogoutPayload {
  success: boolean;
}

export type ILoginResponse = IApiResponse<ILoginPayload>;
export type IRegisterResponse = IApiResponse<IAuthUser>;
export type ILogoutResponse = IApiResponse<ILogoutPayload>;
export type ICurrentProfileResponse = IApiResponse<IAuthUser>;
