<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";

import SlideTransition from "@src/components/ui/transitions/SlideTransition.vue";
import PasswordSection from "@src/components/views/AccessView/RegisterForm/PasswordSection.vue";
import PersonalSection from "@src/components/views/AccessView/RegisterForm/PersonalSection.vue";
import { useAuth } from "@src/composables/useAuth";
import { RouterLink } from "vue-router";

const router = useRouter();
const { register, isLoading, errorMessage } = useAuth();

const email = ref("");
const password = ref("");
const confirmPassword = ref("");
const formErrorMessage = ref("");

// determines what form section to use.
const activeSectionName = ref("personal-section");

// determines what direction the slide animation should use.
const animation = ref("slide-left");

// get the active section component from the section name
const ActiveSection = computed(() => {
  if (activeSectionName.value === "personal-section") {
    return PersonalSection;
  }

  if (activeSectionName.value === "password-section") {
    return PasswordSection;
  }

  return PersonalSection;
});

// (event) to move between modal pages
const openPasswordSection = () => {
  formErrorMessage.value = "";
  animation.value = "slide-left";
  activeSectionName.value = "password-section";
};

const openPersonalSection = () => {
  formErrorMessage.value = "";
  animation.value = "slide-right";
  activeSectionName.value = "personal-section";
};

const handleNext = () => {
  if (!email.value || isLoading.value) {
    return;
  }

  openPasswordSection();
};

const handleBack = () => {
  if (isLoading.value) {
    return;
  }

  openPersonalSection();
};

const handleRegister = async () => {
  formErrorMessage.value = "";

  if (!email.value || !password.value || !confirmPassword.value || isLoading.value) {
    return;
  }

  if (password.value !== confirmPassword.value) {
    formErrorMessage.value = "Passwords do not match.";
    return;
  }

  try {
    await register(email.value, password.value);
    router.push("/access/sign-in/");
  } catch {
    // error message already handled by useAuth composable
  }
};

const displayedErrorMessage = computed(
  () => formErrorMessage.value || errorMessage.value
);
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
          class="h-7 w-auto mb-5 object-contain dark:hidden"
          alt="Rata logo"
        />
        <img
          src="/logo/rata-white.png"
          class="hidden h-7 w-auto mb-5 object-contain dark:block"
          alt="Rata logo"
        />
        <p class="heading-2 text-black/70 dark:text-white/70 mb-4">
          Get started with Rata
        </p>
        <p class="body-3 text-black/75 dark:text-white/70 font-light">
          Sign in to start using messaging!
        </p>
      </div>

      <!--form section-->
      <SlideTransition :animation="animation">
        <component
          :is="ActiveSection"
          :email="email"
          :password="password"
          :confirm-password="confirmPassword"
          :is-loading="isLoading"
          :error-message="displayedErrorMessage"
          @email-changed="email = $event"
          @password-changed="password = $event"
          @confirm-password-changed="confirmPassword = $event"
          @next-clicked="handleNext"
          @back-clicked="handleBack"
          @submit-clicked="handleRegister"
        />
      </SlideTransition>

      <!--bottom text-->
      <div class="flex justify-center">
        <p class="body-2 text-black/70 dark:text-white/70">
          Already have an account?
          <RouterLink to="/access/sign-in/" class="text-indigo-400 opacity-100">
            Sign in
          </RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>
