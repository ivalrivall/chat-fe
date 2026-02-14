<script setup lang="ts">
import useStore from "@src/store/store";
import { onMounted, onUnmounted } from "vue";
import { chatSocket } from "@src/services/chat-socket";
import { IContact, IMessage } from "@src/types";

import FadeTransition from "@src/components/ui/transitions/FadeTransition.vue";
import Navigation from "@src/components/views/HomeView/Navigation/Navigation.vue";
import Sidebar from "@src/components/views/HomeView/Sidebar/Sidebar.vue";
import { getActiveConversationId, moveConversationToTop } from "@src/utils";
import { XMarkIcon } from "@heroicons/vue/24/outline";

const store = useStore();

type IRealtimeNotificationPayload = {
  event?: string;
  chatId?: string;
  senderId?: string;
  senderName?: string;
  sentAt?: string;
  createdAt?: string;
  message?:
    | string
    | {
        chatId?: string;
        chat_id?: string;
        senderId?: string;
        sender_id?: string;
        senderName?: string;
        sender_name?: string;
        content?: string;
        sentAt?: string;
        createdAt?: string;
      };
};

type IRealtimeChatEvent = "chat.message.new" | "chat.message.saved";

type INormalizedRealtimeMessage = {
  chatId: string;
  senderId: string;
  senderName: string;
  content: string;
  sentAt: string;
};

const SUPPORTED_CHAT_EVENTS: IRealtimeChatEvent[] = [
  "chat.message.new",
  "chat.message.saved",
];
const recentIncomingMessageKeys = new Set<string>();

const toDisplayTime = (value: string): string => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const toNormalizedIncomingMessage = (
  payload: IRealtimeNotificationPayload,
  socketEvent?: IRealtimeChatEvent,
): INormalizedRealtimeMessage | undefined => {
  if (!payload) {
    return;
  }

  const eventName = (payload.event || socketEvent || "") as IRealtimeChatEvent;

  if (!SUPPORTED_CHAT_EVENTS.includes(eventName)) {
    return;
  }

  const messagePayload =
    payload.message && typeof payload.message === "object" ? payload.message : undefined;
  const contentFromPayload =
    typeof payload.message === "string"
      ? payload.message
      : (messagePayload?.content ?? "");

  const chatId = String(
    payload.chatId || messagePayload?.chatId || messagePayload?.chat_id || "",
  );
  const senderId = String(
    payload.senderId || messagePayload?.senderId || messagePayload?.sender_id || "",
  );
  const senderName = String(
    payload.senderName || messagePayload?.senderName || messagePayload?.sender_name || "",
  ).trim();
  const sentAt =
    payload.sentAt || payload.createdAt || messagePayload?.sentAt || messagePayload?.createdAt;

  if (!chatId) {
    return;
  }

  return {
    chatId,
    senderId,
    senderName,
    content: contentFromPayload.trim(),
    sentAt: sentAt || new Date().toISOString(),
  };
};

const resolveRealtimeSender = (
  chatId: string,
  senderId: string,
  fallbackName: string,
): IContact => {
  const conversation = store.conversations.find(
    (item) => String(item.id) === String(chatId),
  );
  const sender = conversation?.contacts.find(
    (contact) => String(contact.id) === String(senderId),
  );

  if (sender) {
    return sender;
  }

  const [firstName = "Someone", ...restName] =
    (fallbackName || "Someone").split(" ").filter(Boolean);

  return {
    id: senderId || "unknown",
    firstName,
    lastName: restName.join(" "),
    email: fallbackName || "unknown@local",
    avatar:
      "https://ui-avatars.com/api/?background=4f46e5&color=fff&name=" +
      encodeURIComponent(fallbackName || "Someone"),
    lastSeen: new Date(),
  };
};

const pushRealtimeMessageToConversation = (incoming: INormalizedRealtimeMessage) => {
  const conversationIndex = store.conversations.findIndex(
    (item) => String(item.id) === String(incoming.chatId),
  );

  if (conversationIndex < 0) {
    return;
  }

  const conversation = store.conversations[conversationIndex];
  const sender = resolveRealtimeSender(
    incoming.chatId,
    incoming.senderId,
    incoming.senderName,
  );
  const generatedMessageId = Date.now();
  const nextMessage: IMessage = {
    id: generatedMessageId,
    senderId: incoming.senderId || String(sender.id),
    messageType: "TEXT",
    type: "text",
    content: incoming.content,
    sentAt: incoming.sentAt,
    date: toDisplayTime(incoming.sentAt),
    sender,
    state: "read",
  };

  const activeConversationId = getActiveConversationId();
  const isActiveConversation =
    activeConversationId &&
    String(activeConversationId) === String(incoming.chatId);

  if (isActiveConversation) {
    conversation.messages = [...conversation.messages, nextMessage];
  } else {
    conversation.messages =
      conversation.messages.length > 0
        ? [...conversation.messages.slice(0, -1), nextMessage]
        : [nextMessage];
  }

  store.conversations = moveConversationToTop(store.conversations, incoming.chatId);
};

const getConversationDisplayName = (chatId: string): string => {
  const conversation = store.conversations.find(
    (item) => String(item.id) === String(chatId),
  );

  if (!conversation) {
    return "Conversation";
  }

  if (conversation.name) {
    return conversation.name;
  }

  if (conversation.contacts.length > 0) {
    return conversation.contacts
      .map((contact) => [contact.firstName, contact.lastName].filter(Boolean).join(" "))
      .join(", ");
  }

  return "Conversation";
};

const handleIncomingMessageNotification = (
  payload: IRealtimeNotificationPayload,
  socketEvent?: IRealtimeChatEvent,
) => {
  const incoming = toNormalizedIncomingMessage(payload, socketEvent);

  if (!incoming) {
    return;
  }

  const dedupeKey = `${incoming.chatId}|${incoming.senderId}|${incoming.content}|${incoming.sentAt}`;

  if (recentIncomingMessageKeys.has(dedupeKey)) {
    return;
  }

  recentIncomingMessageKeys.add(dedupeKey);

  if (recentIncomingMessageKeys.size > 100) {
    const oldestKey = recentIncomingMessageKeys.values().next().value;

    if (oldestKey) {
      recentIncomingMessageKeys.delete(oldestKey);
    }
  }

  const currentUserId = store.user ? String(store.user.id) : "";

  if (incoming.senderId && currentUserId && incoming.senderId === currentUserId) {
    return;
  }

  pushRealtimeMessageToConversation(incoming);

  const conversation = store.conversations.find(
    (item) => String(item.id) === String(incoming.chatId),
  );
  const sender = conversation?.contacts.find(
    (contact) => String(contact.id) === String(incoming.senderId),
  );
  const senderName = sender
    ? [sender.firstName, sender.lastName].filter(Boolean).join(" ")
    : incoming.senderName ||
      (incoming.senderId ? `User ${incoming.senderId}` : "Someone");

  const message =
    incoming.content ||
    `New message in ${getConversationDisplayName(incoming.chatId)}`;

  if (store.activeSidebarComponent === "notifications") {
    return;
  }

  store.addNotification({
    flag: "chat",
    title: `New message from ${senderName}`,
    message,
    read: false,
    chatId: incoming.chatId,
    senderId: incoming.senderId,
  });

  console.log("Received new message notification:", {
    chatId: incoming.chatId,
    senderId: incoming.senderId,
    senderName,
    message,
  });

  store.showToast(`New message from ${senderName}`, message);
};

const handleChatMessageSaved = (payload: IRealtimeNotificationPayload) => {
  handleIncomingMessageNotification(payload, "chat.message.saved");
};

const handleChatMessageNew = (payload: IRealtimeNotificationPayload) => {
  handleIncomingMessageNotification(payload, "chat.message.new");
};

onMounted(() => {
  chatSocket.on("chat.message.saved", handleChatMessageSaved);
  chatSocket.on("chat.message.new", handleChatMessageNew);
});

onUnmounted(() => {
  chatSocket.off("chat.message.saved", handleChatMessageSaved);
  chatSocket.off("chat.message.new", handleChatMessageNew);
});
</script>

<template>
  <KeepAlive>
    <div
      class="xs:relative md:static h-full flex xs:flex-col md:flex-row overflow-hidden"
    >
      <!--navigation-bar-->
      <Navigation class="xs:order-1 md:order-none" />
      <!--sidebar-->
      <Sidebar
        class="xs:grow-1 md:grow-0 xs:overflow-y-scroll md:overflow-visible scrollbar-hidden"
      />
      <!--chat-->
      <div
        id="mainContent"
        class="xs:absolute xs:z-10 md:static grow h-full xs:w-full md:w-fit scrollbar-hidden bg-white dark:bg-gray-800 transition-all duration-500"
        :class="
          getActiveConversationId()
            ? ['xs:-left-[0rem]', 'xs:static']
            : ['xs:left-250']
        "
        role="region"
      >
        <router-view v-slot="{ Component }">
          <FadeTransition name="fade" mode="out-in">
            <component :is="Component" :key="getActiveConversationId()" />
          </FadeTransition>
        </router-view>
      </div>

      <div
        v-if="store.toastVisible"
        class="fixed right-6 bottom-6 z-20 w-80 rounded-xl bg-gray-900 text-white shadow-2xl p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="heading-2 mb-1 truncate">{{ store.toastTitle }}</p>
            <p class="body-2 text-white/80 break-words">{{ store.toastMessage }}</p>
          </div>
          <button
            type="button"
            class="shrink-0 text-white/70 hover:text-white"
            aria-label="Close notification toast"
            @click="store.hideToast()"
          >
            <XMarkIcon class="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  </KeepAlive>
</template>

