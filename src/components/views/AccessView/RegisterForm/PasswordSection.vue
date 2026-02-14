<script setup lang="ts">
import PasswordInput from "@src/components/ui/inputs/PasswordInput.vue";
import Button from "@src/components/ui/inputs/Button.vue";

defineProps({
  password: {
    type: String,
    default: "",
  },
  confirmPassword: {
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

defineEmits([
  "passwordChanged",
  "confirmPasswordChanged",
  "submitClicked",
  "backClicked",
]);
</script>

<template>
  <div>
    <div class="mb-5">
      <!--form-->
      <PasswordInput
        :value="password"
        label="Password"
        placeholder="Enter your password"
        class="mb-4"
        @value-changed="(value) => $emit('passwordChanged', value)"
      />

      <PasswordInput
        :value="confirmPassword"
        label="Confirm Password"
        placeholder="Enter your password"
        @value-changed="(value) => $emit('confirmPasswordChanged', value)"
      />

      <p v-if="errorMessage" class="body-3 text-red-500 mt-3">
        {{ errorMessage }}
      </p>
    </div>

    <!--controls-->
    <div class="mb-5">
      <Button
        class="contained-primary contained-text w-full mb-4"
        :loading="isLoading"
        :disabled="!password || !confirmPassword || isLoading"
        @button-clicked="$emit('submitClicked')"
        >Sign up</Button
      >
      <Button
        class="outlined-primary outlined-text w-full"
        :disabled="isLoading"
        @button-clicked="$emit('backClicked')"
      >
        Back
      </Button>
    </div>
  </div>
</template>
