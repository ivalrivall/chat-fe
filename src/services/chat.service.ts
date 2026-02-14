import type {
  IApiResponse,
  IChatListMeta,
  IChatListItem,
  IChatListQuery,
  IChatListResponse,
  ICreateChatRoomData,
  ICreateChatRoomRequest,
  IChatMessageItem,
  IChatMessagesQuery,
  IChatMessagesResponse,
  ISearchChatMessagesQuery,
  ISendChatMessageData,
  ISendChatMessageRequest,
} from "@src/types";
import apiClient from "@src/services/api-client";

type IApiPaginatedResponse<TData> = IApiResponse<TData> & {
  meta: IChatListMeta;
};

type IGraphQLEdge<TNode> = {
  node: TNode;
};

type IGraphQLCollection<TNode> = {
  edges?: IGraphQLEdge<TNode>[];
  pageInfo?: {
    hasNextPage?: boolean;
  };
};

type IGraphQLChatParticipant = {
  id: string;
  user_id: string;
  email?: string;
  users?: {
    email?: string;
  };
  updated_at?: string;
};

type IGraphQLAttachment = {
  id: string;
  created_at: string;
  updated_at: string;
  file_key: string;
  mime_type: string;
  size: number | string;
  attachment_type: "IMAGE" | "VIDEO" | "FILE";
};

type IGraphQLMessageNode = {
  id: string;
  created_at: string;
  updated_at: string;
  chat_id: string;
  sender_id: string;
  content: string | null;
  message_type: "TEXT" | "ATTACHMENT" | "MIXED";
  status: string;
  sequence: number | string;
  sent_at: string;
  chat_message_attachmentsCollection?: IGraphQLCollection<IGraphQLAttachment>;
};

type IGraphQLChatNode = {
  id: string;
  created_at: string;
  updated_at: string;
  name: string | null;
  is_group: boolean;
  chat_participantsCollection?: IGraphQLCollection<IGraphQLChatParticipant>;
  chat_messagesCollection?: IGraphQLCollection<IGraphQLMessageNode>;
};

type IGraphQLConversationListNode = {
  chat: IGraphQLChatNode;
  user_id: string;
};

type IGetConversationListData = {
  chat_participantsCollection?: IGraphQLCollection<IGraphQLConversationListNode>;
};

type IGetConversationMessagesGraphQLData = {
  chat_messagesCollection?: IGraphQLCollection<IGraphQLMessageNode>;
};

type IRestMessageNode = {
  id: string;
  createdAt: string;
  updatedAt: string;
  chatId: string;
  senderId: string;
  content: string | null;
  messageType: "TEXT" | "ATTACHMENT" | "MIXED";
  status: string;
  sequence: number | string;
  sentAt: string;
  attachment?: {
    id: string;
    createdAt: string;
    updatedAt: string;
    fileKey: string;
    mimeType: string;
    size: number | string;
    attachmentType: "IMAGE" | "VIDEO" | "FILE";
  };
  attachments?: Array<{
    id: string;
    createdAt: string;
    updatedAt: string;
    fileKey: string;
    mimeType: string;
    size: number | string;
    attachmentType: "IMAGE" | "VIDEO" | "FILE";
  }>;
};

const CHAT_LIST_ENDPOINT = "/chats/graphql";

const toOffset = (page: number | undefined, take: number | undefined): number => {
  const safePage = page && page > 0 ? page : 1;
  const safeTake = take && take > 0 ? take : 10;

  return (safePage - 1) * safeTake;
};

const getNodes = <TNode>(collection?: IGraphQLCollection<TNode>): TNode[] =>
  (collection?.edges || []).map((edge) => edge.node);

const hasNextPage = (collection?: IGraphQLCollection<unknown>): boolean =>
  Boolean(collection?.pageInfo?.hasNextPage);

const isValidEmail = (value?: string): value is string => {
  if (!value) {
    return false;
  }

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
};

const toFallbackEmail = (userId: string): string => `${userId}@unknown.local`;

const mapAttachment = (
  attachment?: IGraphQLAttachment,
): IChatMessageItem["attachment"] => {
  if (!attachment) {
    return undefined;
  }

  return {
    id: attachment.id,
    createdAt: attachment.created_at,
    updatedAt: attachment.updated_at,
    fileKey: attachment.file_key,
    mimeType: attachment.mime_type,
    size: Number(attachment.size),
    attachmentType: attachment.attachment_type,
  };
};

const mapMessage = (message: IGraphQLMessageNode): IChatMessageItem => {
  const attachments = getNodes(message.chat_message_attachmentsCollection).map(
    mapAttachment,
  ).filter((attachment): attachment is NonNullable<typeof attachment> => Boolean(attachment));

  return {
    id: message.id,
    createdAt: message.created_at,
    updatedAt: message.updated_at,
    chatId: message.chat_id,
    senderId: message.sender_id,
    content: message.content,
    messageType: message.message_type,
    status: message.status,
    sequence: Number(message.sequence),
    sentAt: message.sent_at,
    attachment: attachments[0],
    attachments,
  };
};

const mapRestMessage = (message: IRestMessageNode): IChatMessageItem => {
  const mappedAttachment = message.attachment
    ? {
        id: message.attachment.id,
        createdAt: message.attachment.createdAt,
        updatedAt: message.attachment.updatedAt,
        fileKey: message.attachment.fileKey,
        mimeType: message.attachment.mimeType,
        size: Number(message.attachment.size),
        attachmentType: message.attachment.attachmentType,
      }
    : undefined;

  const mappedAttachments =
    message.attachments?.map((attachment) => ({
      id: attachment.id,
      createdAt: attachment.createdAt,
      updatedAt: attachment.updatedAt,
      fileKey: attachment.fileKey,
      mimeType: attachment.mimeType,
      size: Number(attachment.size),
      attachmentType: attachment.attachmentType,
    })) || [];

  const attachments =
    mappedAttachments.length > 0
      ? mappedAttachments
      : mappedAttachment
        ? [mappedAttachment]
        : [];

  return {
    id: message.id,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
    chatId: message.chatId,
    senderId: message.senderId,
    content: message.content,
    messageType: message.messageType,
    status: message.status,
    sequence: Number(message.sequence),
    sentAt: message.sentAt,
    attachment: attachments[0],
    attachments,
  };
};

const mapChat = (chat: IGraphQLChatNode): IChatListItem => {
  const lastMessage = getNodes(chat.chat_messagesCollection)[0];

  return {
    id: chat.id,
    createdAt: chat.created_at,
    updatedAt: chat.updated_at,
    name: chat.name || "",
    isGroup: chat.is_group,
    participants: getNodes(chat.chat_participantsCollection).map((participant) => {
      const preferredEmail = participant.users?.email || participant.email;

      return {
        id: participant.user_id,
        email: isValidEmail(preferredEmail)
          ? preferredEmail
          : toFallbackEmail(participant.user_id),
        updatedAt: participant.updated_at,
      };
    }),
    lastMessage: lastMessage
      ? {
          messageType: lastMessage.message_type,
          content: lastMessage.content,
          sentAt: lastMessage.sent_at,
          senderEmail: lastMessage.sender_id,
          attachment: mapAttachment(
            getNodes(lastMessage.chat_message_attachmentsCollection)[0],
          ),
        }
      : undefined,
  };
};

export const getConversationList = async (
  query: IChatListQuery = {}
): Promise<IChatListResponse> => {
  const page = query.page || 1;
  const take = query.take || 10;
  const offset = toOffset(page, take);

  const { data } = await apiClient.get<IApiResponse<IGetConversationListData>>(
    CHAT_LIST_ENDPOINT,
    {
      params: {
        page,
        take,
        order: query.order || "ASC",
      },
    },
  );

  const chatParticipantRows = getNodes(data.data?.chat_participantsCollection);
  const chats = chatParticipantRows.map((row) => row.chat);
  const hasNext = hasNextPage(data.data?.chat_participantsCollection);

  return {
    data: chats.map(mapChat),
    meta: {
      page,
      take,
      itemCount: offset + chats.length + (hasNext ? 1 : 0),
      pageCount: hasNext ? page + 1 : page,
      hasPreviousPage: page > 1,
      hasNextPage: hasNext,
    },
  };
};

export const getConversationRoomIds = async (): Promise<string[]> => {
  const { data } = await apiClient.get<IApiResponse<string[]>>("/chats/room-ids");

  return data.data || [];
};

export const getConversationMessages = async (
  chatId: string,
  query: IChatMessagesQuery = {}
): Promise<IChatMessagesResponse> => {
  const page = query.page || 1;
  const take = query.take || 50;
  const offset = toOffset(page, take);

  const { data } = await apiClient.get<IApiResponse<IGetConversationMessagesGraphQLData>>(
    `/chats/${chatId}/messages/graphql`,
    {
      params: {
        order: query.order || "ASC",
        page,
        take,
      },
    },
  );

  const hasNext = hasNextPage(data.data?.chat_messagesCollection);
  const rows = getNodes(data.data?.chat_messagesCollection);

  return {
    data: rows.map(mapMessage),
    meta: {
      page,
      take,
      itemCount: offset + rows.length + (hasNext ? 1 : 0),
      pageCount: hasNext ? page + 1 : page,
      hasPreviousPage: page > 1,
      hasNextPage: hasNext,
    },
  };
};

export const createChatRoom = async (
  payload: ICreateChatRoomRequest,
): Promise<IApiResponse<ICreateChatRoomData>> => {
  const { data } = await apiClient.post<IApiResponse<ICreateChatRoomData>>(
    "/chats",
    payload,
    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  return data;
};

export const searchConversationMessages = async (
  chatId: string,
  query: ISearchChatMessagesQuery = {},
): Promise<IChatMessagesResponse> => {
  const page = query.page || 1;
  const take = query.take || 10;

  const { data } = await apiClient.get<IApiPaginatedResponse<IRestMessageNode[]>>(
    `/chats/${chatId}/messages`,
    {
      params: {
        order: query.order || "ASC",
        page,
        take,
        search: query.search || "",
      },
    },
  );

  return {
    data: (data.data || []).map(mapRestMessage),
    meta: data.meta,
  };
};

export const sendConversationMessage = async (
  chatId: string,
  payload: ISendChatMessageRequest,
): Promise<IApiResponse<ISendChatMessageData>> => {
  const formData = new FormData();
  formData.append("content", payload.content);
  formData.append("clientMessageId", payload.clientMessageId);

  const { data } = await apiClient.post<IApiResponse<ISendChatMessageData>>(
    `/chats/${chatId}/messages`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return data;
};

export type { IChatListItem, IChatMessageItem };
