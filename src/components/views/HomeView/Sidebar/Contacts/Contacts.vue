<script setup lang="ts">
import { UserPlusIcon } from "@heroicons/vue/24/outline";
import type { IContactGroup } from "@src/types";
import type { Ref } from "vue";
import { computed, ref, watch } from "vue";

import { useContacts } from "@src/composables/useContacts";
import useStore from "@src/store/store";

import AddContactModal from "@src/components/shared/modals/AddContactModal.vue";
import NoContacts from "@src/components/states/empty-states/NoContacts.vue";
import MultipleLines from "@src/components/states/loading-states/MultipleLines.vue";
import IconButton from "@src/components/ui/inputs/IconButton.vue";
import SearchInput from "@src/components/ui/inputs/SearchInput.vue";
import SortedContacts from "@src/components/views/HomeView/Sidebar/Contacts/SortedContacts.vue";
import SidebarHeader from "@src/components/views/HomeView/Sidebar/SidebarHeader.vue";

const LOAD_MORE_SCROLL_THRESHOLD = 100;

const store = useStore();
const {
  fetchContacts,
  loadMoreContacts,
  isLoading: isLoadingContacts,
  isLoadingMore,
  hasNextPage,
  errorMessage,
} = useContacts();

const searchText: Ref<string> = ref("");

const openModal = ref(false);

// html element containing the contact groups
const contactContainer: Ref<HTMLElement | null> = ref(null);

// contact groups filtered by search text
const filteredContactGroups = computed<IContactGroup[] | undefined>(() => {
  if (!store.contactGroups) {
    return undefined;
  }

  const keyword = searchText.value.trim().toLowerCase();

  if (!keyword) {
    return store.contactGroups;
  }

  return store.contactGroups
    .map((group) => {
      const contacts = group.contacts.filter((contact) => {
        return (
          contact.email.toLowerCase().includes(keyword) ||
          (contact.role || "").toLowerCase().includes(keyword)
        );
      });

      return {
        ...group,
        contacts,
      };
    })
    .filter((group) => group.contacts.length > 0);
});

watch(
  () => store.user?.id,
  async (userId) => {
    if (userId && (!store.user || store.user.contacts.length === 0)) {
      await fetchContacts();
    }
  },
  { immediate: true },
);

const handleContactsScroll = async (event: Event) => {
  const target = event.target as HTMLElement;

  if (!target || !hasNextPage.value || isLoadingMore.value) {
    return;
  }

  const remainingScroll = target.scrollHeight - target.scrollTop - target.clientHeight;

  if (remainingScroll <= LOAD_MORE_SCROLL_THRESHOLD) {
    await loadMoreContacts();
  }
};

const isLoadingState = computed(
  () => store.status === "loading" || store.delayLoading || isLoadingContacts.value,
);
</script>

<template>
  <div>
    <SidebarHeader>
      <!--title-->
      <template v-slot:title>Contacts</template>

      <!--side actions-->
      <template v-slot:actions>
        <IconButton
          @click="openModal = true"
          class="ic-btn-ghost-primary w-7 h-7"
          title="add contacts"
          aria-label="add contacts"
        >
          <UserPlusIcon class="w-[1.25rem] h-[1.25rem]" />
        </IconButton>
      </template>
    </SidebarHeader>

    <!--search-->
    <div class="px-5 xs:pb-6 md:pb-5">
      <SearchInput :value="searchText" @value-changed="(value) => (searchText = value)" />
    </div>

    <!--content-->
    <div
      ref="contactContainer"
      class="w-full h-full scroll-smooth scrollbar-hidden"
      style="overflow-x: visible; overflow-y: scroll"
      @scroll="handleContactsScroll"
    >
      <MultipleLines
        v-if="isLoadingState"
        v-for="item in 5"
      />

      <SortedContacts
        v-else-if="
          store.status === 'success' &&
          !store.delayLoading &&
          store.user &&
          filteredContactGroups &&
          filteredContactGroups.length > 0
        "
        :contactGroups="filteredContactGroups"
        :bottom-edge="
          (contactContainer as HTMLElement)?.getBoundingClientRect().bottom
        "
      />

      <NoContacts v-else />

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
    </div>

    <!--add contact modal-->
    <AddContactModal
      :open-modal="openModal"
      :close-modal="() => (openModal = false)"
    />
  </div>
</template>
