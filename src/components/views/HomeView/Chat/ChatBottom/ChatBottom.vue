<script setup lang="ts">
import type { Ref } from "vue";
import type { IContact, IConversation, IMessage } from "@src/types";

import useStore from "@src/store/store";
import { computed, ref, inject, onMounted, onUnmounted } from "vue";
import { getConversationIndex, moveConversationToTop } from "@src/utils";
import { sendConversationMessage } from "@src/services/chat.service";
import { chatSocket } from "@src/services/chat-socket";
import { formatApiError } from "@src/utils/formatter";

import {
  CheckIcon,
  FaceSmileIcon,
  MicrophoneIcon,
  PaperAirplaneIcon,
  PaperClipIcon,
  XCircleIcon,
} from "@heroicons/vue/24/outline";
import AttachmentsModal from "@src/components/shared/modals/AttachmentsModal/AttachmentsModal.vue";
import Button from "@src/components/ui/inputs/Button.vue";
import IconButton from "@src/components/ui/inputs/IconButton.vue";
import ScaleTransition from "@src/components/ui/transitions/ScaleTransition.vue";
import ReplyMessage from "@src/components/views/HomeView/Chat/ChatBottom/ReplyMessage.vue";
import EmojiPicker from "@src/components/ui/inputs/EmojiPicker/EmojiPicker.vue";
import Textarea from "@src/components/ui/inputs/Textarea.vue";

const store = useStore();

const activeConversation = <IConversation>inject("activeConversation");

// the content of the message.
const value: Ref<string> = ref("");

// determines whether the app is recording or not.
const recording = ref(false);

// open emoji picker.
const showPicker = ref(false);

// open modal used to send multiple attachments attachments.
const openAttachmentsModal = ref(false);

// sending state for send message API.
const isSending = ref(false);

const sendError = ref("");

const canSendMessage = computed(
  () => value.value.trim().length > 0 && !isSending.value,
);

type IRealtimeSavedNotification = {
  event?: string;
  chatId?: string;
  message?: {
    id?: string;
    chatId?: string;
    chat_id?: string;
    senderId?: string;
    sender_id?: string;
    clientMessageId?: string;
    client_message_id?: string;
  };
};

type IRealtimeMessageEvent = "chat.message.saved" | "chat.message.new";

const generateClientMessageId = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const getCurrentTimeLabel = (): string => {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getSelfContact = (): IContact => {
  const currentUser = store.user;

  if (currentUser) {
    return {
      id: currentUser.id,
      firstName: currentUser.firstName,
      lastName: currentUser.lastName,
      avatar: currentUser.avatar,
      email: currentUser.email,
      lastSeen: currentUser.lastSeen,
    };
  }

  return {
    id: "me",
    firstName: "Me",
    lastName: "",
    avatar: "",
    email: "me@local",
    lastSeen: new Date(),
  };
};

const createOptimisticMessage = (
  content: string,
  clientMessageId: string,
): IMessage => {
  const maxId = activeConversation.messages.reduce((currentMax, message) => {
    return Math.max(currentMax, Number(message.id) || 0);
  }, 0);

  return {
    id: maxId + 1,
    clientMessageId,
    senderId: String(getSelfContact().id),
    type: "text",
    content,
    date: getCurrentTimeLabel(),
    sender: getSelfContact(),
    state: "waiting",
  };
};

// start and stop recording.
const handleToggleRecording = () => {
  recording.value = !recording.value;
};

// stop recording without sending.
const handleCancelRecording = () => {
  recording.value = false;
};

// close picker when you click outside.
const handleClickOutside = (event: Event) => {
  let target = event.target as HTMLElement;
  let parent = target.parentElement as HTMLElement;

  if (
    target &&
    !target.classList.contains("toggle-picker-button") &&
    parent &&
    !parent.classList.contains("toggle-picker-button")
  ) {
    showPicker.value = false;
  }
};

// (event) set the draft message equals the content of the text area
const handleSetDraft = () => {
  const index = getConversationIndex(activeConversation.id);
  if (index !== undefined) {
    store.conversations[index].draftMessage = value.value;
  }
};

const handleSendMessage = async () => {
  if (!activeConversation?.id || !canSendMessage.value) {
    return;
  }

  const trimmedContent = value.value.trim();
  const clientMessageId = generateClientMessageId();
  const optimisticMessage = createOptimisticMessage(trimmedContent, clientMessageId);

  activeConversation.messages.push(optimisticMessage);
  store.conversations = moveConversationToTop(
    store.conversations,
    activeConversation.id,
  );

  isSending.value = true;
  sendError.value = "";

  value.value = "";
  showPicker.value = false;
  handleSetDraft();

  try {
    await sendConversationMessage(String(activeConversation.id), {
      content: trimmedContent,
      clientMessageId,
    });
  } catch (error) {
    optimisticMessage.state = "failed";
    sendError.value = formatApiError(error, "Unable to send message.");
  } finally {
    isSending.value = false;
  }
};

const normalizeRealtimePayload = (
  payload: IRealtimeSavedNotification,
): {
  chatId: string;
  senderId: string;
  clientMessageId: string;
} => {
  const chatId = String(
    payload.chatId || payload.message?.chatId || payload.message?.chat_id || "",
  );
  const senderId = String(
    payload.message?.senderId || payload.message?.sender_id || "",
  );
  const clientMessageId = String(
    payload.message?.clientMessageId || payload.message?.client_message_id || "",
  );

  return {
    chatId,
    senderId,
    clientMessageId,
  };
};

const handleMessageSaved = (payload: IRealtimeSavedNotification) => {
  if (!payload) {
    return;
  }

  const { chatId, senderId, clientMessageId } = normalizeRealtimePayload(payload);

  if (!chatId) {
    return;
  }

  const conversation = store.conversations.find(
    (item) => String(item.id) === String(chatId),
  );

  if (!conversation) {
    return;
  }

  const currentUserId = store.user ? String(store.user.id) : "";

  if (senderId && currentUserId && senderId !== currentUserId) {
    return;
  }

  if (!senderId && !clientMessageId) {
    return;
  }

  const messageToMarkSent = clientMessageId
    ? conversation.messages.find(
        (message) => message.clientMessageId === clientMessageId,
      )
    : [...conversation.messages]
        .reverse()
        .find(
          (message) =>
            message.state === "waiting" &&
            (!senderId ||
              String(message.senderId || message.sender.id || "") === senderId),
        );

  if (messageToMarkSent) {
    messageToMarkSent.state = "sent";
  }

  store.conversations = moveConversationToTop(store.conversations, chatId);
};

const handleRealtimeMessageEvent = (
  payload: IRealtimeSavedNotification,
  _event: IRealtimeMessageEvent,
) => {
  handleMessageSaved(payload);
};

const handleChatMessageSaved = (payload: IRealtimeSavedNotification) => {
  handleRealtimeMessageEvent(payload, "chat.message.saved");
};

const handleChatMessageNew = (payload: IRealtimeSavedNotification) => {
  handleRealtimeMessageEvent(payload, "chat.message.new");
};

onMounted(() => {
  value.value = activeConversation.draftMessage;
  chatSocket.on("chat.message.saved", handleChatMessageSaved);
  chatSocket.on("chat.message.new", handleChatMessageNew);
});

onUnmounted(() => {
  chatSocket.off("chat.message.saved", handleChatMessageSaved);
  chatSocket.off("chat.message.new", handleChatMessageNew);
});
</script>

<template>
  <div class="w-full">
    <!--selected reply display-->
    <div
      class="relative transition-all duration-200"
      :class="{ 'pt-15': activeConversation?.replyMessage }"
    >
      <ReplyMessage />
    </div>

    <div
      class="h-auto min-h-21 p-5 flex items-end"
      v-if="store.status !== 'loading'"
      :class="recording ? ['justify-between'] : []"
    >
      <div class="min-h-[2.75rem]">
        <!--select attachments button-->
        <IconButton
          v-if="!recording"
          class="ic-btn-ghost-primary w-7 h-7 md:mr-5 xs:mr-4"
          title="open select attachments modal"
          aria-label="open select attachments modal"
          @click="openAttachmentsModal = true"
        >
          <PaperClipIcon class="w-[1.25rem] h-[1.25rem]" />
        </IconButton>

        <!--recording timer-->
        <p v-if="recording" class="body-1 text-indigo-300">00:11</p>
      </div>

      <!--message textarea-->
      <div class="grow md:mr-5 xs:mr-4 self-end" v-if="!recording">
        <div class="relative">
          <Textarea
            class="max-h-[5rem] pr-12.5 resize-none scrollbar-hidden"
            @update:modelValue="(newValue: string) => ((value = newValue), handleSetDraft())"
            @keydown.enter.exact.prevent="handleSendMessage"
            :value="value"
            auto-resize
            cols="30"
            rows="1"
            placeholder="Write your message here"
            aria-label="Write your message here"
          />

          <!--emojis-->
          <div class="absolute bottom-[.8125rem] right-0">
            <!--emoji button-->
            <IconButton
              title="toggle emoji picker"
              aria-label="toggle emoji picker"
              @click="showPicker = !showPicker"
              class="ic-btn-ghost-primary toggle-picker-button w-7 h-7 md:mr-5 xs:mr-4"
            >
              <XCircleIcon v-if="showPicker" class="w-[1.25rem] h-[1.25rem]" />
              <FaceSmileIcon
                v-else
                class="w-[1.25rem] h-[1.25rem] text-gray-400 group-hover:text-indigo-300"
              />
            </IconButton>

            <!--emoji picker-->
            <ScaleTransition>
              <div
                v-click-outside="handleClickOutside"
                v-show="showPicker"
                class="absolute z-10 bottom-13.75 md:right-0 xs:right-[-5rem] mt-2"
              >
                <div role="none">
                  <EmojiPicker :show="showPicker" />
                </div>
              </div>
            </ScaleTransition>
          </div>
        </div>
      </div>

      <div class="min-h-[2.75rem]">
        <!--cancel recording button-->
        <div v-if="recording" @click="handleCancelRecording">
          <Button class="ghost-danger ghost-text"> Cancel </Button>
        </div>
      </div>

      <div class="min-h-[2.75rem] flex">
        <!--finish recording button-->
        <IconButton
          v-if="recording"
          title="finish recording"
          aria-label="finish recording"
          @click="handleToggleRecording"
          class="relative group w-7 h-7 flex justify-center items-center outline-none rounded-full bg-indigo-300 hover:bg-green-300 dark:hover:bg-green-400 dark:focus:bg-green-400 focus:outline-none transition-all duration-200"
        >
          <span
            class="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-300 group-hover:bg-green-300 opacity-40"
          >
          </span>

          <MicrophoneIcon
            class="w-[1.25rem] h-[1.25rem] text-white group-hover:hidden"
          />
          <CheckIcon
            class="w-[1.25rem] h-[1.25rem] hidden text-white group-hover:block"
          />
        </IconButton>

        <!--start recording button-->
        <IconButton
          v-else
          @click="handleToggleRecording"
          title="start recording"
          aria-label="start recording"
          class="ic-btn-ghost-primary w-7 h-7 md:mr-5 xs:mr-4"
        >
          <MicrophoneIcon class="w-[1.25rem] h-[1.25rem]" />
        </IconButton>

        <!--send message button-->
        <IconButton
          v-if="!recording"
          class="ic-btn-contained-primary w-7 h-7 active:scale-110"
          :class="{ 'opacity-60 pointer-events-none': !canSendMessage }"
          title="send message"
          aria-label="send message"
          @click="handleSendMessage"
        >
          <PaperAirplaneIcon class="w-4.25 h-4.25" />
        </IconButton>
      </div>
    </div>

    <p v-if="sendError" class="px-5 pb-2 body-2 text-red-500">
      {{ sendError }}
    </p>

    <AttachmentsModal
      :open="openAttachmentsModal"
      :close-modal="() => (openAttachmentsModal = false)"
    />
  </div>
</template>

<style>
input[placeholder="Search emoji"] {
  background: rgba(0, 0, 0, 0);
}

.v3-emoji-picker .v3-header {
  border-bottom: 0;
}

.v3-emoji-picker .v3-footer {
  border-top: 0;
}
</style>
