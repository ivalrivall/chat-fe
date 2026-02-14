export interface IChatListParticipant {
  id: string;
  email: string;
  updatedAt?: string;
}

export interface IChatMessageAttachment {
  id: string;
  createdAt: string;
  updatedAt: string;
  fileKey: string;
  mimeType: string;
  size: number;
  attachmentType: "IMAGE" | "VIDEO" | "FILE";
}

export interface IChatListLastMessage {
  messageType: string;
  content: string | null;
  sentAt: string;
  senderEmail: string;
  attachment?: IChatMessageAttachment;
}

export interface IChatListItem {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  isGroup: boolean;
  participants: IChatListParticipant[];
  lastMessage?: IChatListLastMessage;
}

export interface IChatListMeta {
  page: number;
  take: number;
  itemCount: number;
  pageCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface IChatListResponse {
  data: IChatListItem[];
  meta: IChatListMeta;
}

export interface IChatListQuery {
  order?: "ASC" | "DESC";
  page?: number;
  take?: number;
}

export interface IChatMessageItem {
  id: string;
  createdAt: string;
  updatedAt: string;
  chatId: string;
  senderId: string;
  content: string | null;
  messageType: "TEXT" | "ATTACHMENT" | "MIXED";
  status: string;
  sequence: number;
  sentAt: string;
  attachment?: IChatMessageAttachment;
  attachments?: IChatMessageAttachment[];
}

export interface IChatMessagesResponse {
  data: IChatMessageItem[];
  meta: IChatListMeta;
}

export interface IChatMessagesQuery {
  order?: "ASC" | "DESC";
  page?: number;
  take?: number;
}

export interface ICreateChatRoomRequest {
  participantUserIds: string[];
  name: string;
  isGroup: boolean;
}

export interface ICreateChatRoomData {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  isGroup: boolean;
}

export interface ISearchChatMessagesQuery extends IChatMessagesQuery {
  search?: string;
}

export interface ISendChatMessageRequest {
  content: string;
  clientMessageId: string;
}

export interface ISendChatMessageData {
  status: string;
  brokerMessageId: string;
  clientMessageId: string;
}
