<script setup lang="ts">
import { useAuth } from "@src/composables/useAuth";
import useStore from "@src/store/store";

import {
  ArrowLeftOnRectangleIcon,
  InformationCircleIcon,
} from "@heroicons/vue/24/outline";
import ContactPersonalInfoModal from "@src/components/shared/modals/ContactPersonalInfoModal.vue";
import Dropdown from "@src/components/ui/navigation/Dropdown/Dropdown.vue";
import { RouterLink, useRouter } from "vue-router";
import { computed, ref } from "vue";

const props = defineProps<{
  showDropdown: boolean;
  handleCloseDropdown: () => void;
  handleShowDropdown: () => void;
  id: string;
}>();

const store = useStore();
const { logout } = useAuth();
const router = useRouter();
const openProfileInfoModal = ref(false);

const currentUserAsContact = computed(() => {
  if (!store.user) {
    return undefined;
  }

  return {
    id: store.user.id,
    firstName: store.user.firstName,
    lastName: store.user.lastName,
    avatar: store.user.avatar,
    email: store.user.email,
    role: store.user.role,
    createdAt: store.user.createdAt,
    updatedAt: store.user.updatedAt,
    lastSeen: store.user.lastSeen,
  };
});

// (event) close dropdown menu when clicking outside
const handleCloseOnClickOutside = (event: Event) => {
  if (
    !["user-avatar", "profile-menu-button"].includes(
      (event.target as HTMLButtonElement).id,
    )
  ) {
    props.handleCloseDropdown();
  }
};

const handleLogout = async () => {
  await logout();
  props.handleCloseDropdown();
  await router.push("/access/sign-in/");
};

const handleOpenProfileModal = () => {
  openProfileInfoModal.value = true;
  props.handleCloseDropdown();
};

const handleCloseProfileModal = () => {
  openProfileInfoModal.value = false;
};
</script>

<template>
  <div class="relative">
    <!--toggle dropdown button-->
    <button
      :id="props.id + '-button'"
      @click="handleShowDropdown"
      class="bg-white rounded-full active:scale-110 focus:outline-none focus:scale-110 transition duration-200 ease-out"
      :style="{
        'box-shadow': !store.settings.darkMode
          ? '0 .125rem .3125rem rgba(193, 202, 255, 0.5),.125rem 0 .3125rem rgba(193, 202, 255, 0.5),-0.125rem 0 .3125rem rgba(193, 202, 255, 0.5),0 -0.125rem .3125rem rgba(193, 202, 255, 0.5)'
          : '0 .125rem .3125rem rgba(0, 70, 128, 0.5),.125rem 0 .3125rem rgba(0, 70, 128, 0.5),-0.125rem 0 .3125rem rgba(0, 70, 128, 0.5),0 -0.125rem .3125rem rgba(0, 70, 128, 0.5)',
      }"
      :aria-expanded="showDropdown"
      aria-controls="profile-menu"
      aria-label="toggle profile menu"
    >
      <div
        id="user-avatar"
        :style="{ backgroundImage: `url(${store.user?.avatar})` }"
        class="w-7 h-7 rounded-full bg-cover bg-center"
      ></div>
    </button>

    <!--dropdown menu-->
    <Dropdown
      :id="props.id + '-dropdown'"
      :aria-labelledby="props.id + '-button'"
      :show="props.showDropdown"
      :position="[
        'md:bottom-0',
        'md:left-8',
        'md:top-auto',
        'bottom-12.5',
        'left-[-4.8125rem]',
      ]"
      :handle-click-outside="handleCloseOnClickOutside"
      :close-dropdown="props.handleCloseDropdown"
    >
      <button
        class="dropdown-link dropdown-link-primary"
        aria-label="Show profile information"
        role="menuitem"
        @click="handleOpenProfileModal"
      >
        <InformationCircleIcon
          class="h-5 w-5 mr-3 text-black opacity-60 dark:text-white dark:opacity-70"
        />
        Profile Information
      </button>

      <!-- <RouterLink
        to="/reset/"
        class="dropdown-link dropdown-link-primary"
        aria-label="change password"
        role="menuitem"
        @click="props.handleCloseDropdown"
      >
        <ArrowPathIcon
          class="h-5 w-5 mr-3 text-black opacity-60 dark:text-white dark:opacity-70"
        />
        Password Change
      </RouterLink> -->

      <RouterLink
        to="/access/sign-in/"
        class="dropdown-link dropdown-link-danger"
        aria-label="logout"
        role="menuitem"
        @click.prevent="handleLogout"
      >
        <ArrowLeftOnRectangleIcon class="h-5 w-5 mr-3" />
        Logout
      </RouterLink>
    </Dropdown>

    <ContactPersonalInfoModal
      :open="openProfileInfoModal"
      :contact="currentUserAsContact"
      :close-modal="handleCloseProfileModal"
    />
  </div>
</template>
