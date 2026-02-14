import { io } from "socket.io-client";

const ACCESS_TOKEN_STORAGE_KEY = "accessToken";

const getApiBaseUrl = () => {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

  if (!apiBaseUrl) {
    throw new Error("VITE_API_BASE_URL is not configured.");
  }

  return apiBaseUrl.replace(/\/$/, "");
};

const getAccessToken = () => {
  return localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY) || "";
};

const createSocket = () => {
  const token = getAccessToken();

  return io(`${getApiBaseUrl()}/chat`, {
    autoConnect: false,
    transports: ["websocket"],
    auth: {
      token,
    },
    extraHeaders: token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : undefined,
  });
};

export const chatSocket = createSocket();

chatSocket.on("connect", () => {
  console.log("Connected to chat socket:", chatSocket.id);
});

chatSocket.on("disconnect", () => {
  console.log("Disconnected from chat socket");
});

export const connectChatSocket = () => {
  const token = getAccessToken();

  if (!token) {
    return;
  }

  chatSocket.auth = {
    token,
  };

  chatSocket.io.opts.extraHeaders = {
    Authorization: `Bearer ${token}`,
  };

  if (!chatSocket.connected) {
    chatSocket.connect();
  }
};

export const disconnectChatSocket = () => {
  if (chatSocket.connected) {
    chatSocket.disconnect();
  }
};
