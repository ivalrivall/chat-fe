<script setup lang="ts">
import type { IContact } from "@src/types";

import Button from "@src/components/ui/inputs/Button.vue";
import Modal from "@src/components/ui/utils/Modal.vue";

const props = defineProps<{
  open: boolean;
  contact?: IContact;
  closeModal: () => void;
}>();

const formatDate = (value?: string) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
};
</script>

<template>
  <Modal :open="props.open" :close-modal="props.closeModal">
    <template #content>
      <div class="w-80 bg-white dark:bg-gray-800 rounded py-6 px-5 text-left">
        <div class="flex justify-between items-center mb-5">
          <p id="modal-title" class="heading-1 text-black/70 dark:text-white/70">
            Personal Information
          </p>

          <Button class="outlined-danger ghost-text py-2 px-4" @button-clicked="props.closeModal">
            esc
          </Button>
        </div>

        <div class="space-y-3">
          <p class="body-2 text-black/70 dark:text-white/70">
            <span class="font-semibold">Email:</span>
            {{ props.contact?.email || "-" }}
          </p>
          <p class="body-2 text-black/70 dark:text-white/70">
            <span class="font-semibold">Role:</span>
            {{ props.contact?.role || "-" }}
          </p>
          <p class="body-2 text-black/70 dark:text-white/70 break-all">
            <span class="font-semibold">ID:</span>
            {{ props.contact?.id || "-" }}
          </p>
          <p class="body-2 text-black/70 dark:text-white/70">
            <span class="font-semibold">Joined at:</span>
            {{ formatDate(props.contact?.createdAt) }}
          </p>
          <p class="body-2 text-black/70 dark:text-white/70">
            <span class="font-semibold">Updated at:</span>
            {{ formatDate(props.contact?.updatedAt) }}
          </p>
        </div>
      </div>
    </template>
  </Modal>
</template>
