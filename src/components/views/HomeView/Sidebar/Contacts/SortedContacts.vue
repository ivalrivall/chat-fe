<script setup lang="ts">
import type { IContact, IContactGroup } from "@src/types";
import type { Ref } from "vue";

import { ref } from "vue";
import router from "@src/router";
import { createChatRoom } from "@src/services/chat.service";
import useStore from "@src/store/store";
import { formatApiError } from "@src/utils/formatter";
import { sortConversationsByLatestActivity } from "@src/utils";

import {
  ChatBubbleLeftRightIcon,
  EllipsisVerticalIcon,
  InformationCircleIcon,
} from "@heroicons/vue/24/outline";
import IconButton from "@src/components/ui/inputs/IconButton.vue";
import Dropdown from "@src/components/ui/navigation/Dropdown/Dropdown.vue";
import ContactPersonalInfoModal from "@src/components/shared/modals/ContactPersonalInfoModal.vue";

const props = defineProps<{
  contactGroups?: IContactGroup[];
  bottomEdge?: number;
}>();

const store = useStore();

// the position of the dropdown menu.
const dropdownMenuPosition = ref(["top-6", "right-0"]);
const openPersonalInfoModal = ref(false);
const selectedContact: Ref<IContact | undefined> = ref();
const creatingChatContactId = ref<string | undefined>();
const errorMessage = ref("");

// controls the states of contact dropdown menus
const dropdownMenuStates: Ref<boolean[][] | undefined> = ref(
  props.contactGroups?.map((contactGroup) => {
    let group = contactGroup.contacts.map(() => false);
    return group;
  }),
);

// close all contact dropdown menus
const handleCloseAllMenus = () => {
  dropdownMenuStates.value = props.contactGroups?.map((contactGroup) => {
    let group = contactGroup.contacts.map(() => false);
    return group;
  });
};

// (event) open/close the selected dropdown menu.
const handleToggleDropdown = (
  event: Event,
  groupIndex: number,
  index: number,
) => {
  if (props.bottomEdge) {
    let buttonBottom = (
      event.currentTarget as HTMLElement
    ).getBoundingClientRect().bottom;

    if (buttonBottom >= props.bottomEdge - 75) {
      dropdownMenuPosition.value = ["bottom-6", "right-0"];
    } else {
      dropdownMenuPosition.value = ["top-6", "right-0"];
    }
  }

  dropdownMenuStates.value = (dropdownMenuStates.value as boolean[][]).map(
    (group) => {
      return group.map((value, idx) => {
        if (idx === index) return value;
        else return false;
      });
    },
  );

  dropdownMenuStates.value[groupIndex][index] = !(
    dropdownMenuStates.value as boolean[][]
  )[groupIndex][index];
};

const handleToggleDropdownClick = (
  groupIndex: number,
  index: number,
  event: Event,
) => {
  handleToggleDropdown(event, groupIndex, index);
};

const handleOpenPersonalInfo = (contact: IContact) => {
  selectedContact.value = contact;
  openPersonalInfoModal.value = true;
  handleCloseAllMenus();
};

const handleClosePersonalInfo = () => {
  openPersonalInfoModal.value = false;
  selectedContact.value = undefined;
};

const getContactDisplayName = (contact: IContact): string => {
  const fullName = [contact.firstName, contact.lastName].filter(Boolean).join(" ").trim();

  return fullName || contact.email;
};

const handleStartChat = async (contact: IContact) => {
  if (!store.user || creatingChatContactId.value) {
    return;
  }

  creatingChatContactId.value = String(contact.id);
  errorMessage.value = "";

  try {
    const participantUserIds = [String(store.user.id), String(contact.id)];
    const response = await createChatRoom({
      participantUserIds,
      name: getContactDisplayName(contact),
      isGroup: false,
    });

    const chat = response.data;
    const existingConversationIndex = store.conversations.findIndex(
      (conversation) => String(conversation.id) === String(chat.id),
    );

    const newConversation = {
      id: chat.id,
      type: chat.isGroup ? "group" : "couple",
      name: chat.isGroup ? chat.name : undefined,
      contacts: [
        {
          id: store.user.id,
          firstName: store.user.firstName,
          lastName: store.user.lastName,
          avatar: store.user.avatar,
          email: store.user.email,
          lastSeen: store.user.lastSeen,
        },
        contact,
      ],
      messages: [],
      draftMessage: "",
      unread: 0,
      admins: [],
      avatar: chat.isGroup
        ? `https://ui-avatars.com/api/?background=4f46e5&color=fff&name=${encodeURIComponent(
            chat.name || "Group",
          )}`
        : undefined,
    };

    if (existingConversationIndex >= 0) {
      store.conversations[existingConversationIndex] = {
        ...store.conversations[existingConversationIndex],
        ...newConversation,
      };
      store.conversations = sortConversationsByLatestActivity(store.conversations);
    } else {
      store.conversations = sortConversationsByLatestActivity([
        newConversation,
        ...store.conversations,
      ]);
    }

    store.activeSidebarComponent = "messages";
    handleCloseAllMenus();
    await router.push({ path: `/chat/${chat.id}/` });
  } catch (error) {
    errorMessage.value = formatApiError(error, "Unable to start chat.");
  } finally {
    creatingChatContactId.value = undefined;
  }
};

// (event) close dropdown menu when clicking outside
const handleClickOutside = (event: Event) => {
  let target = event.target as HTMLElement;
  let parentElement = target.parentElement as HTMLElement;

  if (
    target &&
    !target.classList.contains("open-menu") &&
    !(parentElement && parentElement.classList.contains("open-menu"))
  ) {
    handleCloseAllMenus();
  }
};
</script>

<template>
  <div v-for="(group, groupIndex) in props.contactGroups" :key="groupIndex">
    <!--group title-->
    <p class="heading-3 text-black/70 dark:text-white/70 w-full px-5 pb-3 pt-5">
      {{ group.letter }}
    </p>

    <!--contacts-->
    <div v-for="(contact, index) in group.contacts" :key="index">
      <div class="w-full p-5 flex justify-between items-center">
        <button
          class="transition-all duration-200 ease-out text-left"
          :aria-label="contact.email"
        >
          <div class="flex-row">
            <!--contact email-->
            <p class="heading-2 text-black/70 dark:text-white/70 lowercase">
              {{ contact.email }}
            </p>

            <!--contact role-->
            <p class="body-2 text-black/60 dark:text-white/60 mt-1 uppercase">
              {{ contact.role || "UNKNOWN" }}
            </p>
          </div>
        </button>

        <!--dropdown menu-->
        <div class="relative">
          <!--dropdown menu button-->
          <IconButton
            :id="'open-contact-menu-' + index"
            class="open-menu w-6 h-6"
            @click="handleToggleDropdownClick(groupIndex, index, $event)"
            :aria-expanded="
              (dropdownMenuStates as boolean[][])[groupIndex][index]
            "
            :aria-controls="'contact-menu-' + index"
            title="toggle contact menu"
            aria-label="toggle contact menu"
          >
            <EllipsisVerticalIcon class="open-menu h-5 w-5" tabindex="0" />
          </IconButton>

          <Dropdown
            :id="'contact-menu-' + index"
            :close-dropdown="handleCloseAllMenus"
            :handle-click-outside="handleClickOutside"
            :aria-labelledby="'open-contact-menu-' + index"
            :show="(dropdownMenuStates as boolean[][])[groupIndex][index]"
            :position="dropdownMenuPosition"
          >
            <button
              class="dropdown-link dropdown-link-primary"
              aria-label="Show profile information"
              role="menuitem"
              @click="handleOpenPersonalInfo(contact)"
            >
              <InformationCircleIcon
                class="h-5 w-5 mr-3 text-black opacity-60 dark:text-white dark:opacity-70"
              />
              Personal information
            </button>

            <button
              class="dropdown-link dropdown-link-primary"
              aria-label="Start chat"
              role="menuitem"
              :disabled="
                Boolean(creatingChatContactId) &&
                String(creatingChatContactId) === String(contact.id)
              "
              @click="handleStartChat(contact)"
            >
              <ChatBubbleLeftRightIcon class="h-5 w-5 mr-3" />
              {{
                Boolean(creatingChatContactId) &&
                String(creatingChatContactId) === String(contact.id)
                  ? "Creating chat..."
                  : "Start chat"
              }}
            </button>
          </Dropdown>
        </div>
      </div>
    </div>
  </div>

  <p
    v-if="errorMessage"
    class="px-5 pb-3 body-2 text-red-500"
    role="alert"
    aria-live="polite"
  >
    {{ errorMessage }}
  </p>

  <ContactPersonalInfoModal
    :open="openPersonalInfoModal"
    :contact="selectedContact"
    :close-modal="handleClosePersonalInfo"
  />
</template>
