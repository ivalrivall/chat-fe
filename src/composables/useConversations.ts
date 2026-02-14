import {
  getConversationList,
  getConversationRoomIds,
  getConversationMessages,
  searchConversationMessages,
} from "@src/services/chat.service";
import type {
  IAttachment,
  IChatListMeta,
  IChatListItem,
  IChatMessageAttachment,
  IChatMessageItem,
  IChatListParticipant,
  IContact,
  IConversation,
  IChatMessagesQuery,
  IMessage,
} from "@src/types";
import { formatApiError } from "@src/utils/formatter";
import { ref } from "vue";

const AVATAR_BASE_URL = "https://ui-avatars.com/api/?background=4f46e5&color=fff&name=";

const resolveAttachmentUrl = (fileKey: string): string => {
  if (/^https?:\/\//i.test(fileKey)) {
    return fileKey;
  }

  const storageBaseUrl = (
    import.meta.env.VITE_STORAGE_BASE_URL as string | undefined
  )?.replace(/\/$/, "");

  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(
    /\/$/,
    "",
  );

  const baseUrl = storageBaseUrl || apiBaseUrl;

  if (!baseUrl) {
    return fileKey;
  }

  return `${baseUrl}/${fileKey.replace(/^\//, "")}`;
};

const toNumber = (value: string): number => {
  const parsed = Number.parseInt(value.replace(/\D/g, ""), 10);

  if (Number.isNaN(parsed)) {
    return Date.now();
  }

  return parsed;
};

const getFilenameFromFileKey = (fileKey: string): string => {
  const parts = fileKey.split("/");
  return parts[parts.length - 1] || fileKey;
};

const formatBytes = (size: number): string => {
  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const mapAttachmentType = (attachmentType: IChatMessageAttachment["attachmentType"]) => {
  switch (attachmentType) {
    case "IMAGE":
      return "image";
    case "VIDEO":
      return "video";
    default:
      return "file";
  }
};

const toDisplayTime = (value: string): string => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const splitName = (value: string): { firstName: string; lastName: string } => {
  const [firstName = "Unknown", ...rest] = value.trim().split(" ");

  return {
    firstName,
    lastName: rest.join(" "),
  };
};

const mapParticipantToContact = (participant: IChatListParticipant): IContact => {
  const participantEmail = participant.email;
  const { firstName, lastName } = splitName(participantEmail);

  return {
    id: participant.id,
    firstName,
    lastName,
    email: participantEmail,
    avatar: `${AVATAR_BASE_URL}${encodeURIComponent(participantEmail)}`,
    lastSeen: new Date(participant.updatedAt || Date.now()),
    updatedAt: participant.updatedAt,
  };
};

const mapMessageAttachment = (
  attachment: IChatMessageAttachment,
): IAttachment => {
  const mappedType = mapAttachmentType(attachment.attachmentType);
  const url = resolveAttachmentUrl(attachment.fileKey);

  return {
    id: toNumber(attachment.id),
    type: mappedType,
    name: getFilenameFromFileKey(attachment.fileKey),
    size: formatBytes(attachment.size),
    url,
    thumbnail: mappedType === "video" ? url : undefined,
  };
};

const mapMessageTypeToUiType = (messageType: IChatMessageItem["messageType"]) => {
  switch (messageType) {
    case "TEXT":
      return "text";
    case "ATTACHMENT":
      return "attachment";
    case "MIXED":
      return "mixed";
    default:
      return "text";
  }
};

const mapChatMessageToMessage = (
  message: IChatMessageItem,
  contacts: IContact[],
): IMessage => {
  const fallbackSender: IContact = {
    id: "system",
    firstName: "System",
    lastName: "",
    email: "system@local",
    avatar: `${AVATAR_BASE_URL}${encodeURIComponent("System")}`,
    lastSeen: new Date(),
  };
  const sender =
    contacts.find((contact) => String(contact.id) === String(message.senderId)) ||
    fallbackSender;
  const messageAttachments =
    message.attachments && message.attachments.length > 0
      ? message.attachments
      : message.attachment
        ? [message.attachment]
        : [];
  const attachments = messageAttachments.map(mapMessageAttachment);
  const content = message.content ?? undefined;

  return {
    id: Number(message.sequence || toNumber(message.id)),
    senderId: message.senderId,
    messageType: message.messageType,
    type: mapMessageTypeToUiType(message.messageType),
    content,
    sentAt: message.sentAt,
    date: toDisplayTime(message.sentAt),
    sender,
    state: "read",
    attachment: messageAttachments[0],
    attachments: attachments.length > 0 ? attachments : undefined,
  };
};

const sortMessagesChronologically = (messages: IMessage[]): IMessage[] => {
  return [...messages].sort((first, second) => {
    const firstSentAt = first.sentAt ? new Date(first.sentAt).getTime() : NaN;
    const secondSentAt = second.sentAt ? new Date(second.sentAt).getTime() : NaN;
    const canUseSentAt = Number.isFinite(firstSentAt) && Number.isFinite(secondSentAt);

    if (canUseSentAt && firstSentAt !== secondSentAt) {
      return firstSentAt - secondSentAt;
    }

    return first.id - second.id;
  });
};

const mapChatItemToConversation = (item: IChatListItem): IConversation => {
  const contacts = item.participants.map(mapParticipantToContact);
  const fallbackSender: IContact = {
    id: "system",
    firstName: "System",
    lastName: "",
    email: "system@local",
    avatar: `${AVATAR_BASE_URL}${encodeURIComponent("System")}`,
    lastSeen: new Date(),
  };
  const sender =
    contacts.find((contact) => contact.email === item.lastMessage?.senderEmail) ||
    contacts[0] ||
    fallbackSender;

  const previewSentAt = item.lastMessage?.sentAt;
  const parsedPreviewSentAt = previewSentAt
    ? new Date(previewSentAt).getTime()
    : Number.NaN;
  const previewMessageId = Number.isFinite(parsedPreviewSentAt)
    ? parsedPreviewSentAt
    : toNumber(String(item.id));

  const messages: IMessage[] = item.lastMessage
    ? [
        {
          id: previewMessageId,
          type: item.lastMessage.messageType?.toLowerCase(),
          content: item.lastMessage.content ?? undefined,
          sentAt: item.lastMessage.sentAt,
          date: toDisplayTime(item.lastMessage.sentAt),
          sender,
          state: "read",
          attachments: item.lastMessage.attachment
            ? [mapMessageAttachment(item.lastMessage.attachment)]
            : undefined,
        },
      ]
    : [];

  return {
    id: item.id,
    type: item.isGroup ? "group" : "couple",
    name: item.isGroup ? item.name : undefined,
    contacts,
    messages,
    draftMessage: "",
    unread: 0,
    admins: [],
    avatar: item.isGroup
      ? `${AVATAR_BASE_URL}${encodeURIComponent(item.name || "Group")}`
      : undefined,
  };
};

export const useConversations = () => {
  const isLoading = ref(false);
  const isLoadingMessages = ref(false);
  const errorMessage = ref("");

  const fetchConversations = async (): Promise<IConversation[]> => {
    isLoading.value = true;
    errorMessage.value = "";

    try {
      const response = await getConversationList({ order: "ASC", page: 1, take: 10 });

      return response.data.map(mapChatItemToConversation);
    } catch (error) {
      errorMessage.value = formatApiError(error, "Unable to load conversations.");
      return [];
    } finally {
      isLoading.value = false;
    }
  };

  const fetchConversationMessages = async (
    conversation: IConversation,
  ): Promise<IMessage[]> => {
    isLoadingMessages.value = true;

    try {
      const response = await getConversationMessages(String(conversation.id), {
        order: "DESC",
        page: 1,
        take: 3,
      });

      return sortMessagesChronologically(
        response.data.map((message) =>
          mapChatMessageToMessage(message, conversation.contacts),
        ),
      );
    } catch (error) {
      errorMessage.value = formatApiError(error, "Unable to load messages.");
      return conversation.messages || [];
    } finally {
      isLoadingMessages.value = false;
    }
  };

  const fetchRoomIds = async (): Promise<string[]> => {
    try {
      return await getConversationRoomIds();
    } catch (error) {
      errorMessage.value = formatApiError(error, "Unable to load room ids.");
      return [];
    }
  };

  const fetchConversationMessagesPage = async (
    conversation: IConversation,
    query: IChatMessagesQuery = {},
  ): Promise<{ messages: IMessage[]; meta: IChatListMeta }> => {
    isLoadingMessages.value = true;

    const page = query.page || 1;
    const take = query.take || 3;

    try {
      const response = await getConversationMessages(String(conversation.id), {
        order: query.order || "ASC",
        page,
        take,
      });

      return {
        messages: sortMessagesChronologically(
          response.data.map((message) =>
            mapChatMessageToMessage(message, conversation.contacts),
          ),
        ),
        meta: response.meta,
      };
    } catch (error) {
      errorMessage.value = formatApiError(error, "Unable to load messages.");

      return {
        messages: [],
        meta: {
          page,
          take,
          itemCount: 0,
          pageCount: page,
          hasPreviousPage: page > 1,
          hasNextPage: false,
        },
      };
    } finally {
      isLoadingMessages.value = false;
    }
  };

  const searchMessagesInConversation = async (
    conversation: IConversation,
    search: string,
  ): Promise<IMessage[]> => {
    const keyword = search.trim();

    if (!keyword) {
      return [];
    }

    isLoadingMessages.value = true;

    try {
      const response = await searchConversationMessages(String(conversation.id), {
        order: "ASC",
        page: 1,
        take: 50,
        search: keyword,
      });

      return sortMessagesChronologically(
        response.data.map((message) =>
          mapChatMessageToMessage(message, conversation.contacts),
        ),
      );
    } catch (error) {
      errorMessage.value = formatApiError(error, "Unable to search messages.");
      return [];
    } finally {
      isLoadingMessages.value = false;
    }
  };

  return {
    isLoading,
    isLoadingMessages,
    errorMessage,
    fetchConversations,
    fetchRoomIds,
    fetchConversationMessages,
    fetchConversationMessagesPage,
    searchMessagesInConversation,
  };
};
