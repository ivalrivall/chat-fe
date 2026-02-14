// @ts-nocheck
import { API_ERROR_MESSAGE_MAP } from "@src/constants/api-error-messages";

const isMessageKey = (value) => {
  return /^[a-z0-9]+([._-][a-z0-9]+)+$/i.test(value);
};

const getMappedErrorMessage = (key) => {
  const entry = Object.entries(API_ERROR_MESSAGE_MAP).find(
    ([mapKey]) => mapKey === key,
  );

  return entry ? entry[1] : null;
};

const translateMessageValue = (message, fallback) => {
  if (Array.isArray(message)) {
    const translatedMessages = message
      .map((entry) => translateMessageValue(entry, fallback))
      .filter((entry) => Boolean(entry));

    return translatedMessages.length > 0 ? translatedMessages.join(", ") : null;
  }

  if (typeof message !== "string") {
    return null;
  }

  const normalizedMessage = message.trim();

  if (!normalizedMessage) {
    return null;
  }

  const mappedMessage = getMappedErrorMessage(normalizedMessage);
  if (mappedMessage) {
    return mappedMessage;
  }

  if (isMessageKey(normalizedMessage)) {
    return fallback;
  }

  return normalizedMessage;
};

/**
 * Normalize unknown API errors into a readable message for the UI.
 */
export const formatApiError = (
  error,
  fallback = "Something went wrong. Please try again.",
) => {
  if (error && typeof error === "object") {
    const backendMessage = error.backendMessage;
    const translatedBackendMessage = translateMessageValue(
      backendMessage,
      fallback,
    );

    if (translatedBackendMessage) {
      return translatedBackendMessage;
    }
  }

  if (error instanceof Error && error.message) {
    const translatedMessage = translateMessageValue(error.message, fallback);

    if (translatedMessage) {
      return translatedMessage;
    }
  }

  return fallback;
};

/**
 * Convert token expiration seconds to absolute expiration timestamp (ms).
 */
export const getTokenExpiryTime = (expiresInSeconds) => {
  return Date.now() + expiresInSeconds * 1000;
};

const toValidDate = (value) => {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const getDayStart = (date) => {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  return dayStart;
};

export const isSameCalendarDay = (firstValue, secondValue) => {
  const firstDate = toValidDate(firstValue);
  const secondDate = toValidDate(secondValue);

  if (!firstDate || !secondDate) {
    return false;
  }

  return getDayStart(firstDate).getTime() === getDayStart(secondDate).getTime();
};

export const getHumanReadableDayLabel = (value, locale = "en-US") => {
  const date = toValidDate(value);

  if (!date) {
    return "";
  }

  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};
