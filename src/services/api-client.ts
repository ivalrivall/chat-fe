// @ts-nocheck
import axios from "axios";
import router from "@src/router";
import { disconnectChatSocket } from "@src/services/chat-socket";

const ACCESS_TOKEN_STORAGE_KEY = "accessToken";
const ACCESS_TOKEN_EXPIRY_STORAGE_KEY = "accessTokenExpiry";
const AUTH_USER_STORAGE_KEY = "authUser";
const LOGIN_PATH = "/access/sign-in/";
let isHandlingUnauthorized = false;

const getApiBaseUrl = () => {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

  if (!apiBaseUrl) {
    throw new Error("VITE_API_BASE_URL is not configured.");
  }

  return apiBaseUrl.replace(/\/$/, "");
};

const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
});

const createApiClientError = (params) => {
  const apiError = new Error(params.message);

  return Object.assign(apiError, {
    name: "ApiClientError",
    statusCode: params.statusCode,
    errorCode: params.errorCode,
    path: params.path,
    timestamp: params.timestamp,
    backendMessage: params.backendMessage,
    errors: params.errors,
  });
};

const normalizeMessage = (message) => {
  if (Array.isArray(message)) {
    return message.join(", ");
  }

  if (typeof message === "string" && message.trim().length > 0) {
    return message;
  }

  return "Request failed.";
};

const clearAuthStorage = () => {
  disconnectChatSocket();
  localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  localStorage.removeItem(ACCESS_TOKEN_EXPIRY_STORAGE_KEY);
  localStorage.removeItem(AUTH_USER_STORAGE_KEY);
};

const handleUnauthorizedResponse = async () => {
  if (window.location.pathname === LOGIN_PATH || isHandlingUnauthorized) {
    return;
  }

  isHandlingUnauthorized = true;

  try {
    clearAuthStorage();

    await router.push(LOGIN_PATH).catch(() => undefined);
  } finally {
    isHandlingUnauthorized = false;
  }
};

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (axios.isAxiosError(error)) {
      const statusCode = error.response?.status;
      const hasAuthorizationHeader = Boolean(
        error.config?.headers?.Authorization ||
          error.config?.headers?.authorization,
      );
      const isOnLoginPage = window.location.pathname === LOGIN_PATH;

      if (statusCode === 401 && (hasAuthorizationHeader || !isOnLoginPage)) {
        await handleUnauthorizedResponse();
      }

      const payload = error.response?.data;
      const fallbackMessage =
        error instanceof Error ? error.message : "Request failed.";

      return Promise.reject(
        createApiClientError({
          message: normalizeMessage(payload?.message) || fallbackMessage,
          statusCode: payload?.statusCode,
          errorCode: payload?.errorCode,
          path: payload?.path,
          timestamp: payload?.timestamp,
          backendMessage: payload?.message,
          errors: payload?.errors,
        }),
      );
    }

    const fallbackMessage =
      error instanceof Error ? error.message : "Request failed.";

    return Promise.reject(createApiClientError({ message: fallbackMessage }));
  },
);

export default apiClient;
