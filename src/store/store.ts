import { defineStore } from "pinia";
import type { Ref } from "vue";
import { computed, ref } from "vue";

import defaults from "@src/constants/defaults";
import type {
  IConversation,
  IContactGroup,
  IUser,
  INotification,
  ISettings,
  IEmoji,
} from "@src/types";

const normalizeNotification = (
  notification: Partial<INotification>,
): INotification => {
  const nowIso = new Date().toISOString();

  return {
    id:
      notification.id ||
      `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    flag: notification.flag || "security",
    title: notification.title || "Notification",
    message: notification.message || "",
    createdAt: notification.createdAt || nowIso,
    read: Boolean(notification.read),
    chatId: notification.chatId,
    senderId: notification.senderId,
  };
};

const useStore = defineStore("chat", () => {
  // local storage
  const storage = JSON.parse(localStorage.getItem("chat") || "{}");

  // app status refs
  const status = ref("idle");

  // app data refs
  // data refs
  const user: Ref<IUser | undefined> = ref(storage.user);
  const conversations: Ref<IConversation[]> = ref(storage.conversations || []);
  const roomIds: Ref<string[]> = ref(storage.roomIds || []);
  const notifications: Ref<INotification[]> = ref(
    Array.isArray(storage.notifications)
      ? storage.notifications.map((item: Partial<INotification>) =>
          normalizeNotification(item),
        )
      : [],
  );
  const archivedConversations: Ref<IConversation[]> = ref(
    storage.archivedConversations || []
  );
  const settings: Ref<ISettings> = ref(
    storage.settings || defaults.defaultSettings
  );
  const recentEmoji: Ref<IEmoji[]> = ref(storage.recentEmoji || []);
  const emojiSkinTone: Ref<string> = ref(storage.emojiSkinTone || "neutral");

  // ui refs
  const activeSidebarComponent: Ref<string> = ref(
    storage.activeSidebarComponent || "messages"
  );
  const delayLoading = ref(true);
  const conversationOpen: Ref<string | undefined> = ref(
    storage.conversationOpen
  );

  // contacts grouped alphabetically.
  const contactGroups: Ref<IContactGroup[] | undefined> = computed(() => {
    if (user.value) {
      let sortedContacts = [...user.value.contacts];

      sortedContacts.sort();

      let groups: IContactGroup[] = [];
      let currentLetter: string = "";
      let groupNames: string[] = [];

      // create an array of letter for every different sort level.
      for (let contact of sortedContacts) {
        // if the first letter is different create a new group.
        if (contact.firstName[0].toUpperCase() !== currentLetter) {
          currentLetter = contact.firstName[0].toUpperCase();
          groupNames.push(currentLetter);
        }
      }

      // create an array that groups contact names based on the first letter;
      for (let groupName of groupNames) {
        let group: IContactGroup = { letter: groupName, contacts: [] };
        for (let contact of sortedContacts) {
          if (contact.firstName[0].toUpperCase() === groupName) {
            group.contacts.push(contact);
          }
        }
        groups.push(group);
      }

      return groups;
    }
  });

  const getStatus = computed(() => status);
  const unreadNotificationsCount = computed(
    () => notifications.value.filter((notification) => !notification.read).length,
  );
  const toastVisible = ref(false);
  const toastTitle = ref("");
  const toastMessage = ref("");
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  const addNotification = (notification: Partial<INotification>) => {
    notifications.value.unshift(normalizeNotification(notification));
  };

  const markAllNotificationsAsRead = () => {
    notifications.value = notifications.value.map((notification) => ({
      ...notification,
      read: true,
    }));
  };

  const removeNotification = (notificationId: string) => {
    notifications.value = notifications.value.filter(
      (notification) => notification.id !== notificationId,
    );
  };

  const clearNotifications = () => {
    notifications.value = [];
  };

  const markNotificationAsRead = (notificationId: string) => {
    notifications.value = notifications.value.map((notification) =>
      notification.id === notificationId
        ? {
            ...notification,
            read: true,
          }
        : notification,
    );
  };

  const showToast = (title: string, message: string) => {
    toastTitle.value = title;
    toastMessage.value = message;
    toastVisible.value = true;

    if (toastTimer) {
      clearTimeout(toastTimer);
    }

    toastTimer = setTimeout(() => {
      toastVisible.value = false;
    }, 3000);
  };

  const hideToast = () => {
    toastVisible.value = false;
  };

  return {
    // status refs
    status,
    getStatus,

    // data refs
    user,
    conversations,
    roomIds,
    contactGroups,
    notifications,
    unreadNotificationsCount,
    addNotification,
    markAllNotificationsAsRead,
    removeNotification,
    clearNotifications,
    markNotificationAsRead,
    toastVisible,
    toastTitle,
    toastMessage,
    showToast,
    hideToast,
    archivedConversations,
    settings,
    recentEmoji,
    emojiSkinTone,

    // ui refs
    activeSidebarComponent,
    delayLoading,
    conversationOpen,
  };
});

export default useStore;
