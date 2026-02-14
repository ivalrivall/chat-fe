<script setup lang="ts">
import type { IConversation, IMessage } from "@src/types";
import type { Ref } from "vue";

import Lenis from "lenis";
import { useInfiniteScroll } from "@vueuse/core";
import { useConversations } from "@src/composables/useConversations";
import {
  computed,
  inject,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from "vue";
import { getHumanReadableDayLabel, isSameCalendarDay } from "@src/utils/formatter";

import useStore from "@src/store/store";

import Message from "@src/components/views/HomeView/Chat/ChatMiddle/Message/Message.vue";
import TimelineDivider from "@src/components/views/HomeView/Chat/ChatMiddle/TimelineDivider.vue";

const props = defineProps<{
  handleSelectMessage: (messageId: number) => void;
  handleDeselectMessage: (messageId: number) => void;
  selectedMessages: number[];
}>();

const store = useStore();
const { fetchConversationMessagesPage } = useConversations();

const container: Ref<HTMLElement | null> = ref(null);
const content: Ref<HTMLElement | null> = ref(null);
const lenis: Ref<Lenis | null> = ref(null);
let rafId = 0;

const activeConversation = inject<IConversation>("activeConversation");

if (!activeConversation) {
  throw new Error("ChatMiddle requires an injected activeConversation.");
}

const MESSAGE_PAGE_SIZE = 3;
const TOP_LOAD_THRESHOLD = 80;

const currentPage = ref(1);
const hasNextPage = ref(true);
const isFetchingOlder = ref(false);

const scrollToBottomSmooth = async (duration = 0.35) => {
  if (!container.value) {
    return;
  }

  await nextTick();

  if (lenis.value) {
    lenis.value.scrollTo("bottom", {
      duration,
      immediate: false,
      force: true,
    });

    return;
  }

  container.value.scrollTop = container.value.scrollHeight;
};

// checks whether the previous message was sent by the same user.
const isFollowUp = (index: number, previousIndex: number): boolean => {
  if (previousIndex < 0) {
    return false;
  } else {
    let previousSender = activeConversation.messages[previousIndex].sender.id;
    let currentSender = activeConversation.messages[index].sender.id;
    return previousSender === currentSender;
  }
};

// checks whether the message is sent by the authenticated user.
const isSelf = (message: IMessage): boolean => {
  if (!store.user) {
    return false;
  }

  const currentUserId = String(store.user.id);
  const senderId = message.senderId
    ? String(message.senderId)
    : String(message.sender.id);

  return senderId === currentUserId;
};

const timelineDividerByIndex = computed<boolean[]>(() => {
  return activeConversation.messages.map((message, index, messages) => {
    if (index === 0) {
      return true;
    }

    const previousMessage = messages[index - 1];

    if (!message?.sentAt || !previousMessage?.sentAt) {
      return false;
    }

    return !isSameCalendarDay(message.sentAt, previousMessage.sentAt);
  });
});

const getTimelineLabel = (message: IMessage): string => {
  return getHumanReadableDayLabel(message.sentAt);
};

const mergeUniqueMessages = (olderMessages: IMessage[], existingMessages: IMessage[]) => {
  const existingMessageIds = new Set(existingMessages.map((message) => message.id));

  return [
    ...olderMessages.filter((message) => !existingMessageIds.has(message.id)),
    ...existingMessages,
  ].sort((first, second) => {
    const firstSentAt = first.sentAt ? new Date(first.sentAt).getTime() : NaN;
    const secondSentAt = second.sentAt ? new Date(second.sentAt).getTime() : NaN;
    const canUseSentAt = Number.isFinite(firstSentAt) && Number.isFinite(secondSentAt);

    if (canUseSentAt && firstSentAt !== secondSentAt) {
      return firstSentAt - secondSentAt;
    }

    return first.id - second.id;
  });
};

const loadOlderMessages = async () => {
  if (!container.value || !activeConversation?.id) {
    return;
  }

  if (isFetchingOlder.value || !hasNextPage.value) {
    return;
  }

  isFetchingOlder.value = true;

  const targetConversationId = String(activeConversation.id);
  const previousScrollHeight = container.value.scrollHeight;
  const previousScrollTop = container.value.scrollTop;

  try {
    const nextPage = currentPage.value + 1;
    const { messages, meta } = await fetchConversationMessagesPage(activeConversation, {
      order: "DESC",
      page: nextPage,
      take: MESSAGE_PAGE_SIZE,
    });

    if (String(activeConversation.id) !== targetConversationId) {
      return;
    }

    if (messages.length > 0) {
      activeConversation.messages = mergeUniqueMessages(
        messages,
        activeConversation.messages,
      );

      await nextTick();

      if (container.value) {
        const newScrollHeight = container.value.scrollHeight;
        container.value.scrollTop =
          newScrollHeight - previousScrollHeight + previousScrollTop;
      }
    }

    currentPage.value = nextPage;
    hasNextPage.value = meta.hasNextPage;
  } finally {
    isFetchingOlder.value = false;
  }
};

const canLoadMoreMessages = () => {
  return Boolean(activeConversation?.id) && hasNextPage.value && !isFetchingOlder.value;
};

// scroll messages to bottom.
onMounted(() => {
  if (!container.value) {
    return;
  }

  if (content.value) {
    lenis.value = new Lenis({
      wrapper: container.value,
      content: content.value,
      smoothWheel: true,
      wheelMultiplier: 0.9,
    });

    const raf = (time: number) => {
      lenis.value?.raf(time);
      rafId = requestAnimationFrame(raf);
    };

    rafId = requestAnimationFrame(raf);
  }

  void scrollToBottomSmooth(0);

  currentPage.value = Math.max(
    1,
    Math.ceil((activeConversation?.messages.length || 0) / MESSAGE_PAGE_SIZE),
  );
  hasNextPage.value = true;
});

watch(
  () => activeConversation.messages.length,
  async (length, previousLength) => {
    if (!length || length <= previousLength || isFetchingOlder.value) {
      return;
    }

    await scrollToBottomSmooth();
  },
  { flush: "post" },
);

onUnmounted(() => {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  lenis.value?.destroy();
  lenis.value = null;
});

useInfiniteScroll(
  container,
  async () => {
    await loadOlderMessages();
  },
  {
    direction: "top",
    distance: TOP_LOAD_THRESHOLD,
    canLoadMore: canLoadMoreMessages,
  },
);
</script>

<template>
  <div
    ref="container"
    class="grow px-5 py-5 flex flex-col overflow-y-scroll scrollbar-hidden"
  >
    <div ref="content" class="flex flex-col pb-[5.25rem]">
      <div
        v-if="store.status !== 'loading'"
        v-for="(message, index) in activeConversation.messages"
        :key="index"
      >
        <TimelineDivider
          v-if="timelineDividerByIndex[index]"
          :label="getTimelineLabel(message)"
        />

        <Message
          :message="message"
          :self="isSelf(message)"
          :follow-up="isFollowUp(index, index - 1)"
          :divider="timelineDividerByIndex[index]"
          :selected="props.selectedMessages.includes(message.id)"
          :handle-select-message="handleSelectMessage"
          :handle-deselect-message="handleDeselectMessage"
        />
      </div>
    </div>
  </div>
</template>
