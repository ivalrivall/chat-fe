export interface IApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  timestamp: string;
  path: string;
}

export interface IApiErrorResponse {
  success?: boolean;
  statusCode?: number;
  message?: string | string[];
  errors?: unknown[];
  errorCode?: string;
  timestamp?: string;
  path?: string;
}

export interface IApiClientError extends Error {
  statusCode?: number;
  errorCode?: string;
  path?: string;
  timestamp?: string;
  backendMessage?: string | string[];
  errors?: unknown[];
}
