<script setup lang="ts">
import type { INotification } from "@src/types";

import {
  ArrowPathIcon,
  ChatBubbleLeftRightIcon,
  LockClosedIcon,
  PlusCircleIcon,
  XMarkIcon,
} from "@heroicons/vue/24/outline";

const props = defineProps<{
  notification: INotification;
}>();

const emit = defineEmits<{
  (event: "read", notificationId: string): void;
  (event: "delete", notificationId: string): void;
}>();
</script>

<template>
  <div
    class="w-full px-5 py-5 mb-3 flex rounded outline-none transition-colors duration-200"
    :class="props.notification.read ? 'bg-transparent' : 'bg-indigo-50 dark:bg-gray-700/50'"
    tabindex="0"
    :aria-label="props.notification.message"
    @click="emit('read', props.notification.id)"
  >
    <!--notifications icon-->
    <div class="mr-4">
      <div
        class="w-7 h-7 flex justify-center items-center rounded-full transition duration-500"
        :class="{
          'bg-blue-100 dark:bg-blue-600':
            props.notification.flag === 'account-update',
          'bg-yellow-100 dark:bg-yellow-600':
            props.notification.flag === 'security',
          'bg-green-100 dark:bg-green-600':
            props.notification.flag === 'added-to-group',
          'bg-indigo-100 dark:bg-indigo-600':
            props.notification.flag === 'chat',
        }"
      >
        <ArrowPathIcon
          v-if="props.notification.flag === 'account-update'"
          class="w-5 h-5 stroke-1 text-blue-500 dark:text-white transition duration-500"
        />
        <LockClosedIcon
          v-else-if="props.notification.flag === 'security'"
          class="w-5 h-5 stroke-1 text-yellow-500 dark:text-white transition duration-500"
        />
        <PlusCircleIcon
          v-else-if="props.notification.flag === 'added-to-group'"
          class="w-5 h-5 stroke-1 text-green-500 dark:text-white transition duration-500"
        />
        <ChatBubbleLeftRightIcon
          v-else-if="props.notification.flag === 'chat'"
          class="w-5 h-5 stroke-1 text-indigo-500 dark:text-white transition duration-500"
        />
      </div>
    </div>

    <!--notification content-->
    <div class="grow">
      <p class="heading-2 text-black/70 dark:text-white/70 mb-2">
        {{ props.notification.title }}
      </p>

      <p class="body-2 text-black/70 dark:text-white/70">
        {{ props.notification.message }}
      </p>
    </div>

    <button
      type="button"
      class="ml-2 h-7 w-7 shrink-0 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 transition"
      aria-label="Delete notification"
      @click.stop="emit('delete', props.notification.id)"
    >
      <XMarkIcon class="h-5 w-5" />
    </button>
  </div>
</template>
