<script setup lang="ts">
import { useAuth } from "@src/composables/useAuth";
import { ref } from "vue";
import { RouterLink, useRouter } from "vue-router";

import Button from "@src/components/ui/inputs/Button.vue";
import LabeledTextInput from "@src/components/ui/inputs/LabeledTextInput.vue";
import PasswordInput from "@src/components/ui/inputs/PasswordInput.vue";

const router = useRouter();
const { login, isLoading, errorMessage } = useAuth();

const email = ref("");
const password = ref("");

const handleEmailChanged = (value: string) => {
  email.value = value;
};

const handlePasswordChanged = (value: string) => {
  password.value = value;
};

const handleLogin = async () => {
  if (!email.value || !password.value || isLoading.value) {
    return;
  }

  try {
    await login(email.value, password.value);
    router.push("/chat/");
  } catch {
    // error message already handled by useAuth composable
  }
};
</script>

<template>
  <div
    class="p-5 md:basis-1/2 xs:basis-full flex flex-col justify-center items-center"
  >
    <div class="w-full md:px-[26%] xs:px-[10%]">
      <!--header-->
      <div class="mb-6 flex flex-col">
        <img
          src="/logo/rata-red.jpg"
          class="h-7 w-auto mb-4 object-contain dark:hidden"
          alt="Rata logo"
        />
        <img
          src="/logo/rata-white.png"
          class="hidden h-7 w-auto mb-4 object-contain dark:block"
          alt="Rata logo"
        />
        <p class="heading-2 text-black/70 dark:text-white/70 mb-4">
          Welcome back
        </p>
        <p class="body-3 text-black/75 dark:text-white/70 font-light">
          Create an account a start messaging now!
        </p>
      </div>

      <!--form-->
      <div class="mb-6">
        <LabeledTextInput
          label="Email"
          placeholder="Enter your email"
          :value="email"
          class="mb-5"
          @value-changed="handleEmailChanged"
        />
        <PasswordInput
          :value="password"
          label="Password"
          placeholder="Enter your password"
          @value-changed="handlePasswordChanged"
        />
        <p v-if="errorMessage" class="body-3 text-red-500 mt-3">
          {{ errorMessage }}
        </p>
      </div>

      <!--local controls-->
      <div class="mb-6">
        <p class="body-2 text-black/70 dark:text-white/70 mb-4 text-center">
          Don't have an account?
          <RouterLink to="/access/sign-up/" class="text-indigo-400 opacity-100">
            Sign up
          </RouterLink>
        </p>
        <Button
          class="contained-primary contained-text w-full mb-4"
          :loading="isLoading"
          :disabled="!email || !password || isLoading"
          @button-clicked="handleLogin"
          >Sign in</Button
        >
      </div>
    </div>
  </div>
</template>
