import {
  getCurrentProfile as getCurrentProfileService,
  login as loginService,
  logout as logoutService,
  register as registerService,
} from "@src/services/auth.service";
import {
  connectChatSocket,
  disconnectChatSocket,
} from "@src/services/chat-socket";
import useStore from "@src/store/store";
import type { IAuthUser, IUser } from "@src/types";
import { formatApiError, getTokenExpiryTime } from "@src/utils/formatter";
import { ref } from "vue";

const ACCESS_TOKEN_STORAGE_KEY = "accessToken";
const ACCESS_TOKEN_EXPIRY_STORAGE_KEY = "accessTokenExpiry";
const AUTH_USER_STORAGE_KEY = "authUser";

export const useAuth = () => {
  const store = useStore();
  const isLoading = ref(false);
  const errorMessage = ref("");

  const getDisplayNameFromEmail = (email: string) => {
    const username = email.split("@")[0] || "User";
    const parts = username
      .split(/[._-]/)
      .filter(Boolean)
      .map((part) => part[0].toUpperCase() + part.slice(1));

    return {
      firstName: parts[0] || "User",
      lastName: parts.slice(1).join(" "),
    };
  };

  const mapAuthUserToStoreUser = (authUser: IAuthUser): IUser => {
    const { firstName, lastName } = getDisplayNameFromEmail(authUser.email);

    return {
      id: authUser.id,
      firstName,
      lastName,
      email: authUser.email,
      role: authUser.role,
      createdAt: authUser.createdAt,
      updatedAt: authUser.updatedAt,
      avatar: `https://ui-avatars.com/api/?background=4f46e5&color=fff&name=${encodeURIComponent(
        [firstName, lastName].filter(Boolean).join(" ") || authUser.email,
      )}`,
      token: localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY) || "",
      lastSeen: new Date(),
      contacts: [],
    };
  };

  const persistAuthUser = (authUser: IAuthUser) => {
    localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(authUser));
    store.user = mapAuthUserToStoreUser(authUser);
  };

  const clearAuthStorage = () => {
    disconnectChatSocket();
    localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
    localStorage.removeItem(ACCESS_TOKEN_EXPIRY_STORAGE_KEY);
    localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    store.user = undefined;
  };

  const fetchCurrentProfile = async (): Promise<IAuthUser> => {
    const response = await getCurrentProfileService();
    persistAuthUser(response.data);

    return response.data;
  };

  const initializeAuthSession = async (): Promise<IAuthUser | undefined> => {
    const accessToken = localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);

    if (!accessToken) {
      clearAuthStorage();
      return undefined;
    }

    try {
      const profile = await fetchCurrentProfile();
      connectChatSocket();

      return profile;
    } catch {
      clearAuthStorage();
      return undefined;
    }
  };

  const login = async (email: string, password: string): Promise<IAuthUser> => {
    isLoading.value = true;
    errorMessage.value = "";

    try {
      const response = await loginService({ email, password });
      const loginData = response.data;

      localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, loginData.accessToken.token);
      localStorage.setItem(
        ACCESS_TOKEN_EXPIRY_STORAGE_KEY,
        String(getTokenExpiryTime(loginData.accessToken.expiresIn))
      );

      const profile = await fetchCurrentProfile().catch(() => loginData.user);
      persistAuthUser(profile);
      connectChatSocket();

      return profile;
    } catch (error) {
      errorMessage.value = formatApiError(error, "Unable to sign in.");
      throw error;
    } finally {
      isLoading.value = false;
    }
  };

  const register = async (
    email: string,
    password: string
  ): Promise<IAuthUser> => {
    isLoading.value = true;
    errorMessage.value = "";

    try {
      const response = await registerService({ email, password });

      return response.data;
    } catch (error) {
      errorMessage.value = formatApiError(error, "Unable to sign up.");
      throw error;
    } finally {
      isLoading.value = false;
    }
  };

  const logout = async (): Promise<void> => {
    isLoading.value = true;
    errorMessage.value = "";

    try {
      await logoutService();
    } catch (error) {
      errorMessage.value = formatApiError(error, "Unable to sign out.");
    } finally {
      clearAuthStorage();
      isLoading.value = false;
    }
  };

  return {
    isLoading,
    errorMessage,
    initializeAuthSession,
    fetchCurrentProfile,
    login,
    register,
    logout,
  };
};
