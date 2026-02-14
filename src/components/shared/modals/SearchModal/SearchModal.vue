<script setup lang="ts">
import type { IConversation, IMessage } from "@src/types";

import { onBeforeUnmount, ref, watch } from "vue";

import { useConversations } from "@src/composables/useConversations";
import NoMessage from "@src/components/states/empty-states/NoMessage.vue";
import Button from "@src/components/ui/inputs/Button.vue";
import SearchInput from "@src/components/ui/inputs/SearchInput.vue";
import Modal from "@src/components/ui/utils/Modal.vue";
import MessageItem from "@src/components/shared/modals/SearchModal/MessageItem.vue";
import ScrollBox from "@src/components/ui/utils/ScrollBox.vue";

const props = defineProps<{
  open: boolean;
  closeModal: () => void;
  conversation: IConversation;
}>();

const { isLoadingMessages, errorMessage, searchMessagesInConversation } =
  useConversations();
const SEARCH_DEBOUNCE_MS = 500;

const keyword = ref("");
const searchedMessages = ref<IMessage[]>([]);
const hasSearched = ref(false);
const lastSearchedKeyword = ref("");

let debounceTimer: ReturnType<typeof setTimeout> | undefined;

const resetState = () => {
  keyword.value = "";
  searchedMessages.value = [];
  hasSearched.value = false;
  lastSearchedKeyword.value = "";
};

const handleKeywordChanged = (value: string) => {
  keyword.value = value;
};

const fetchSearchedMessages = async (search: string) => {
  const trimmedKeyword = search.trim();

  if (!trimmedKeyword) {
    searchedMessages.value = [];
    hasSearched.value = false;
    lastSearchedKeyword.value = "";
    return;
  }

  if (trimmedKeyword === lastSearchedKeyword.value) {
    return;
  }

  hasSearched.value = true;
  lastSearchedKeyword.value = trimmedKeyword;
  searchedMessages.value = await searchMessagesInConversation(
    props.conversation,
    trimmedKeyword,
  );
};

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      resetState();
    }
  },
);

watch(keyword, (value) => {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  if (!props.open) {
    return;
  }

  if (!value.trim()) {
    void fetchSearchedMessages(value);
    return;
  }

  debounceTimer = setTimeout(() => {
    void fetchSearchedMessages(value);
  }, SEARCH_DEBOUNCE_MS);
});

onBeforeUnmount(() => {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
});
</script>

<template>
  <Modal :open="props.open" :close-modal="props.closeModal">
    <template v-slot:content>
      <div class="w-75 py-6 bg-white dark:bg-gray-800 rounded">
        <!--header-->
        <div class="mb-6 px-5 flex justify-between items-center">
          <p
            id="modal-title"
            class="heading-1 text-black/70 dark:text-white/70"
            tabindex="0"
          >
            Messages
          </p>

          <Button
            @click="props.closeModal"
            class="outlined-danger ghost-text py-2 px-4"
            typography="body-4"
          >
            esc
          </Button>
        </div>

        <!--search-->
        <div class="mx-5 mb-5">
          <SearchInput :value="keyword" @value-changed="handleKeywordChanged" />
        </div>

        <!--message-->
        <ScrollBox class="max-h-57.5 overflow-y-scroll">
          <p
            v-if="isLoadingMessages && hasSearched"
            class="px-5 pb-5 body-2 text-black/70 dark:text-white/70"
          >
            Searching messages...
          </p>

          <p
            v-else-if="errorMessage && hasSearched"
            class="px-5 pb-5 body-2 text-red-500"
          >
            {{ errorMessage }}
          </p>

          <MessageItem
            v-else-if="searchedMessages.length > 0"
            v-for="message in searchedMessages"
            :message="message"
            :key="message.id"
          />

          <NoMessage vertical v-else-if="hasSearched" />
        </ScrollBox>
      </div>
    </template>
  </Modal>
</template>
