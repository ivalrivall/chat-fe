<script setup lang="ts">
import useStore from "@src/store/store";

import NoNotifications from "@src/components/states/empty-states/NoNotifications.vue";
import Circle2Lines from "@src/components/states/loading-states/Circle2Lines.vue";
import Notification from "@src/components/views/HomeView/Sidebar/Notifications/Notification.vue";
import SidebarHeader from "@src/components/views/HomeView/Sidebar/SidebarHeader.vue";

const store = useStore();

const handleReadNotification = (notificationId: string) => {
  store.markNotificationAsRead(notificationId);
};

const handleDeleteNotification = (notificationId: string) => {
  store.removeNotification(notificationId);
};

const handleClearNotifications = () => {
  store.clearNotifications();
};
</script>

<template>
  <div>
    <SidebarHeader>
      <template v-slot:title>Notifications</template>
      <template v-slot:actions>
        <button
          type="button"
          class="body-2 text-red-500 hover:text-red-600 transition disabled:opacity-40"
          :disabled="store.notifications.length === 0"
          @click="handleClearNotifications"
        >
          Clear all
        </button>
      </template>
    </SidebarHeader>

    <div
      class="w-full h-full scroll-smooth scrollbar-hidden"
      style="overflow-x: visible; overflow-y: scroll"
    >
      <Circle2Lines
        v-if="
          store.status === 'loading' ||
          (store.delayLoading && store.notifications.length > 0)
        "
        v-for="item in 6"
      />

      <Notification
        v-else-if="store.status === 'success' && !store.delayLoading"
        v-for="notification in store.notifications"
        :notification="notification"
        :key="notification.id"
        @read="handleReadNotification"
        @delete="handleDeleteNotification"
      />

      <NoNotifications v-else />
    </div>
  </div>
</template>
