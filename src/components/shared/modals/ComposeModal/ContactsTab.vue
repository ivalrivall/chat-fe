<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";

import { useContacts } from "@src/composables/useContacts";
import useStore from "@src/store/store";
import type { IContact } from "@src/types";

import NoContacts from "@src/components/states/empty-states/NoContacts.vue";
import Circle2Lines from "@src/components/states/loading-states/Circle2Lines.vue";
import SearchInput from "@src/components/ui/inputs/SearchInput.vue";
import ContactItem from "@src/components/shared/blocks/ContactItem.vue";
import ScrollBox from "@src/components/ui/utils/ScrollBox.vue";

const LOAD_MORE_SCROLL_THRESHOLD = 100;

const store = useStore();
const {
  fetchContacts,
  loadMoreContacts,
  isLoading,
  isLoadingMore,
  hasNextPage,
  errorMessage,
} = useContacts();

const searchText = ref("");

const filteredContacts = computed<IContact[]>(() => {
  const contacts = store.user?.contacts || [];
  const keyword = searchText.value.trim().toLowerCase();

  if (!keyword) {
    return contacts;
  }

  return contacts.filter((contact) => {
    return (
      contact.email.toLowerCase().includes(keyword) ||
      (contact.role || "").toLowerCase().includes(keyword)
    );
  });
});

const handleScroll = async (event: Event) => {
  const target = event.target as HTMLElement;

  if (!target || !hasNextPage.value || isLoadingMore.value) {
    return;
  }

  const remainingScroll = target.scrollHeight - target.scrollTop - target.clientHeight;

  if (remainingScroll <= LOAD_MORE_SCROLL_THRESHOLD) {
    await loadMoreContacts();
  }
};

watch(
  () => store.user?.id,
  async (userId) => {
    if (userId && (!store.user || store.user.contacts.length === 0)) {
      await fetchContacts();
    }
  },
  { immediate: true },
);

onMounted(async () => {
  if (store.user && store.user.contacts.length === 0 && !isLoading.value) {
    await fetchContacts();
  }
});
</script>

<template>
  <div class="pb-6">
    <!--search-->
    <div class="mx-5 mb-5">
      <SearchInput
        :value="searchText"
        @value-changed="(value) => (searchText = value)"
      />
    </div>

    <!--contacts-->
    <ScrollBox class="overflow-y-scroll max-h-50" @scroll="handleScroll">
      <Circle2Lines
        v-if="store.status === 'loading' || store.delayLoading || isLoading"
        v-for="item in 3"
      />

      <ContactItem
        v-else-if="
          store.status === 'success' &&
          !store.delayLoading &&
          store.user &&
          filteredContacts.length > 0
        "
        v-for="(contact, index) in filteredContacts"
        :key="index"
        :contact="contact"
      />

      <NoContacts vertical v-else />

      <p
        v-if="isLoadingMore"
        class="px-5 py-3 body-2 text-black/60 dark:text-white/60"
      >
        Loading more contacts...
      </p>

      <p
        v-if="errorMessage"
        class="px-5 pb-3 body-2 text-red-500"
        role="alert"
        aria-live="polite"
      >
        {{ errorMessage }}
      </p>
    </ScrollBox>
  </div>
</template>
