<script setup lang="ts">
import { ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import useStore from "@src/store/store";

import {
  BellIcon,
  ChatBubbleOvalLeftIcon,
  Cog6ToothIcon,
  MoonIcon,
  SunIcon,
  UserIcon,
} from "@heroicons/vue/24/solid";
import AccountDropdown from "@src/components/views/HomeView/Navigation/AccountDropdown.vue";
import Logo from "@src/components/views/HomeView/Navigation/Logo.vue";
import NavLink from "@src/components/views/HomeView/Navigation/NavLink.vue";

const store = useStore();
const router = useRouter();
const route = useRoute();

const showDropdown = ref(false);

const sidebarPathMap = {
  messages: "/messages/",
  contacts: "/contacts/",
  notifications: "/notification/",
  settings: "/settings/",
};

const syncSidebarFromRoute = () => {
  const path = route.path;

  if (path.startsWith("/contacts/")) {
    store.activeSidebarComponent = "contacts";
    return;
  }

  if (path.startsWith("/notification/")) {
    store.activeSidebarComponent = "notifications";
    return;
  }

  if (path.startsWith("/settings/")) {
    store.activeSidebarComponent = "settings";
    return;
  }

  if (
    path.startsWith("/messages/") ||
    path === "/chat/" ||
    path.startsWith("/chat/")
  ) {
    store.activeSidebarComponent = "messages";
  }
};

const navigateToMessages = async () => {
  store.activeSidebarComponent = "messages";
  const targetPath = sidebarPathMap.messages;

  if (route.path !== targetPath) {
    await router.push(targetPath);
  }
};

const navigateToContacts = async () => {
  store.activeSidebarComponent = "contacts";
  const targetPath = sidebarPathMap.contacts;

  if (route.path !== targetPath) {
    await router.push(targetPath);
  }
};

const navigateToNotifications = async () => {
  store.markAllNotificationsAsRead();
  store.activeSidebarComponent = "notifications";
  const targetPath = sidebarPathMap.notifications;

  if (route.path !== targetPath) {
    await router.push(targetPath);
  }
};

const navigateToSettings = async () => {
  store.activeSidebarComponent = "settings";
  const targetPath = sidebarPathMap.settings;

  if (route.path !== targetPath) {
    await router.push(targetPath);
  }
};

watch(
  () => route.path,
  () => {
    syncSidebarFromRoute();
  },
  { immediate: true },
);
</script>

<template>
  <div
    class="xs:w-full md:w-11 md:h-full md:py-7 xs:py-5 px-5 flex xs:flex-row md:flex-col items-center transition-all duration-500"
  >
    <!--logo-->
    <Logo />

    <!--main navigation-->
    <div class="grow">
      <nav aria-label="Main navigation">
        <ul class="xs:flex md:block xs:justify-between xs:items-center">
          <!--message button-->
          <li>
            <NavLink
              :icon="ChatBubbleOvalLeftIcon"
              title="Conversations"
              :active="store.activeSidebarComponent === 'messages'"
              @click="navigateToMessages"
            />
          </li>

          <!--contacts list button-->
          <li>
            <NavLink
              :icon="UserIcon"
              title="Contacts"
              :active="store.activeSidebarComponent === 'contacts'"
              @click="navigateToContacts"
            />
          </li>

          <!--dropdown button small screen-->
          <li>
            <AccountDropdown
              id="small-profile-menu"
              class="xs:block md:hidden"
              aria-labelledby="small-profile-menu-button"
              :show-dropdown="showDropdown"
              :handle-show-dropdown="() => (showDropdown = true)"
              :handle-close-dropdown="() => (showDropdown = false)"
            />
          </li>

          <!--notifications button-->
          <li class="xs:hidden md:inline">
            <NavLink
              :icon="BellIcon"
              title="Notifications"
              :notifications="store.unreadNotificationsCount"
              :active="store.activeSidebarComponent === 'notifications'"
              @click="navigateToNotifications"
            />
          </li>

          <!--settings button small screen-->
          <li class="xs:inline md:hidden">
            <NavLink
              :icon="Cog6ToothIcon"
              title="Settings"
              :active="store.activeSidebarComponent === 'settings'"
              @click="navigateToSettings"
            />
          </li>
        </ul>
      </nav>
    </div>

    <!--secondary navigation-->
    <div>
      <nav aria-label="Extra navigation" class="xs:hidden md:block">
        <ul>
          <!--toggle dark mode button-->
          <li>
            <NavLink
              :icon="store.settings.darkMode ? SunIcon : MoonIcon"
              title="Night mode"
              @click="store.settings.darkMode = !store.settings.darkMode"
            />
          </li>
          <!--settings button-->
          <li>
            <NavLink
              :icon="Cog6ToothIcon"
              title="Settings"
              :active="store.activeSidebarComponent === 'settings'"
              @click="navigateToSettings"
            />
          </li>
        </ul>
      </nav>

      <!--separator-->
      <hr
        class="xs:hidden md:block mb-6 border-gray-100 dark:border-gray-600"
      />

      <!--user avatar-->
      <AccountDropdown
        id="profile-menu"
        class="xs:hidden md:block"
        aria-labelledby="profile-menu-button"
        :show-dropdown="showDropdown"
        :handle-show-dropdown="() => (showDropdown = true)"
        :handle-close-dropdown="() => (showDropdown = false)"
      />
    </div>
  </div>
</template>
