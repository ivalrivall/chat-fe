<script setup lang="ts">
import type { IContact } from "@src/types";

import { computed } from "vue";

defineEmits(["contactSelected"]);

const props = defineProps<{
  contact: IContact;
  variant?: string;
  active?: boolean;
  unselectable?: boolean;
}>();

const displayEmail = computed(() => props.contact.email || "-");

const formattedLastSeen = computed(() => {
  if (!props.contact.updatedAt) {
    return "Last seen -";
  }

  const date = new Date(props.contact.updatedAt);

  if (Number.isNaN(date.getTime())) {
    return "Last seen -";
  }

  const readableDate = date.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return `Last seen ${readableDate}`;
});
</script>

<template>
  <div>
    <component
      :is="props.variant === 'card' ? 'div' : 'button'"
      @click="
        props.variant === 'card'
          ? () => {}
          : $emit('contactSelected', props.contact)
      "
      class="w-full p-5 flex transition duration-200 ease-out outline-none"
      :class="{
        'hover:bg-indigo-50 active:bg-indigo-100 focus:bg-indigo-50 dark:hover:bg-gray-600 dark:focus:bg-gray-600':
          props.variant !== 'card',
        'bg-indigo-50 dark:bg-gray-600': props.active,
      }"
    >
      <!--profile image-->
      <div class="mr-4 shrink-0">
        <div
          :style="{ backgroundImage: `url(${props.contact.avatar})` }"
          class="w-7 h-7 rounded-full bg-cover bg-center"
        ></div>
      </div>

      <div class="w-full min-w-0 flex flex-col items-start">
        <div class="w-full mb-3 flex justify-between items-center gap-3">
          <!--contact name-->
          <component
            :is="props.variant === 'card' && !props.unselectable ? 'a' : 'div'"
            @click="
              props.variant === 'card'
                ? $emit('contactSelected', props.contact)
                : () => {}
            "
            href="#"
            class="min-w-0 flex items-center"
          >
            <p class="heading-2 text-black/70 dark:text-white/70 truncate">
              {{ displayEmail }}
            </p>

            <slot name="tag" />
          </component>

          <!--optional menu-->
          <div class="relative">
            <slot name="menu" />
          </div>
        </div>

        <!--contact last seen-->
        <p class="body-2 text-black/70 dark:text-white/70">{{ formattedLastSeen }}</p>
      </div>

      <!--optional checkbox-->
      <div class="h-full flex flex-col justify-center items-center">
        <slot name="checkbox"></slot>
      </div>
    </component>
  </div>
</template>
