<script setup lang="ts">
import Button from "@src/components/ui/inputs/Button.vue";
import LabeledTextInput from "@src/components/ui/inputs/LabeledTextInput.vue";

defineProps({
  email: {
    type: String,
    default: "",
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
  errorMessage: {
    type: String,
    default: "",
  },
});

defineEmits(["emailChanged", "nextClicked"]);
</script>

<template>
  <div>
    <!--form-->
    <div class="mb-5">
      <LabeledTextInput
        label="Email"
        placeholder="Enter your email"
        :value="email"
        class="mb-5"
        @value-changed="(value) => $emit('emailChanged', value)"
      />
      <p v-if="errorMessage" class="body-3 text-red-500 mt-3">
        {{ errorMessage }}
      </p>
    </div>

    <!--local controls-->
    <div class="mb-6">
      <Button
        class="contained-primary contained-text w-full mb-4"
        :loading="isLoading"
        :disabled="!email || isLoading"
        @button-clicked="$emit('nextClicked')"
        >Next</Button
      >
    </div>
  </div>
</template>
