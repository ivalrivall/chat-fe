export interface IUser {
  id: number | string;
  firstName: string;
  lastName: string;
  email: string;
  role?: string;
  createdAt?: string;
  updatedAt?: string;
  avatar: string;
  token: string;
  lastSeen: Date;
  contacts: IContact[];
}

export interface IContact {
  id: number | string;
  firstName: string;
  lastName: string;
  avatar: string;
  email: string;
  role?: string;
  createdAt?: string;
  updatedAt?: string;
  lastSeen: Date;
}

export interface IPreviewData {
  title: string;
  image?: string;
  description: string;
  domain: string;
  link: string;
}

export interface IAttachment {
  id: number;
  type: string;
  name: string;
  size: string;
  url: string;
  thumbnail?: string;
  file?: File;
}

export interface IRecording {
  id: number;
  size: string;
  src: string;
  duration: string;
  file?: File;
}

export type IMessageType = "TEXT" | "ATTACHMENT" | "MIXED";

export type IMessageAttachmentType = "IMAGE" | "VIDEO" | "FILE";

export interface IMessageAttachment {
  id: string;
  createdAt: string;
  updatedAt: string;
  fileKey: string;
  mimeType: string;
  size: number;
  attachmentType: IMessageAttachmentType;
}

export interface IMessage {
  id: number;
  clientMessageId?: string;
  senderId?: string;
  messageType?: IMessageType;
  type?: string;
  content?: string | IRecording | null;
  sentAt?: string;
  senderEmail?: string;
  attachment?: IMessageAttachment;
  date: string;
  sender: IContact;
  replyTo?: number;
  previewData?: IPreviewData;
  attachments?: IAttachment[];
  state: string;
}

export interface IConversation {
  id: number | string;
  type: string;
  name?: string;
  avatar?: string;
  admins?: number[];
  contacts: IContact[];
  messages: IMessage[];
  pinnedMessage?: IMessage;
  pinnedMessageHidden?: boolean;
  replyMessage?: IMessage;
  unread?: number;
  draftMessage: string;
}

export interface IContactGroup {
  letter: string;
  contacts: IContact[];
}

export interface INotification {
  id: string;
  flag: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  chatId?: string;
  senderId?: string;
}

export interface ISettings {
  lastSeen: boolean;
  readReceipt: boolean;
  joiningGroups: boolean;
  privateMessages: boolean;
  darkMode: boolean;
  borderedTheme: boolean;
  allowNotifications: boolean;
  keepNotifications: boolean;
}

export interface ICall {
  type: string;
  direction: string;
  status: string;
  date: string;
  length: string;
  members: IContact[];
  adminIds: number[];
}

export interface IEmoji {
  n: string[];
  u: string;
  r?: string;
  v?: string[];
}
