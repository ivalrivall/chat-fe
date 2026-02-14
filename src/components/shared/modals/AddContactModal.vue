<script setup lang="ts">
import { computed, ref } from "vue";

import { useAuth } from "@src/composables/useAuth";
import Button from "@src/components/ui/inputs/Button.vue";
import LabeledTextInput from "@src/components/ui/inputs/LabeledTextInput.vue";
import PasswordInput from "@src/components/ui/inputs/PasswordInput.vue";
import Modal from "@src/components/ui/utils/Modal.vue";

const props = defineProps<{
  openModal: boolean;
  closeModal: () => void;
}>();

const { register, isLoading, errorMessage } = useAuth();

const email = ref("");
const password = ref("");
const formErrorMessage = ref("");

const displayedErrorMessage = computed(
  () => formErrorMessage.value || errorMessage.value,
);

const resetForm = () => {
  email.value = "";
  password.value = "";
  formErrorMessage.value = "";
};

const handleCloseModal = () => {
  resetForm();
  props.closeModal();
};

const handleAddContact = async () => {
  formErrorMessage.value = "";

  if (!email.value || !password.value || isLoading.value) {
    return;
  }

  try {
    await register(email.value, password.value);
    handleCloseModal();
  } catch {
    // error message already handled by useAuth composable
  }
};
</script>

<template>
  <Modal :open="props.openModal" :closeModal="handleCloseModal">
    <template v-slot:content>
      <div class="w-75 bg-white dark:bg-gray-800 rounded py-6">
        <!--modal header-->
        <div class="flex justify-between items-center px-5">
          <p
            id="modal-title"
            class="heading-1 text-black/70 dark:text-white/70"
            tabindex="0"
          >
            Add Contact
          </p>

          <Button
            class="outlined-danger ghost-text py-2 px-4"
            @button-clicked="handleCloseModal"
          >
            esc
          </Button>
        </div>

        <!--text input-->
        <div class="px-5 pb-5 pt-6">
          <LabeledTextInput
            type="text"
            placeholder="Email"
            :value="email"
            class="mb-4"
            @value-changed="(value) => (email = value)"
          />

          <PasswordInput
            placeholder="Password"
            :value="password"
            @value-changed="(value) => (password = value)"
          />

          <p v-if="displayedErrorMessage" class="body-3 text-red-500 mt-3">
            {{ displayedErrorMessage }}
          </p>
        </div>

        <!--submit button-->
        <div class="px-5">
          <Button
            class="contained-primary contained-text w-full py-4"
            :loading="isLoading"
            :disabled="!email || !password || isLoading"
            @button-clicked="handleAddContact"
          >
            Add
          </Button>
        </div>
      </div>
    </template>
  </Modal>
</template>
