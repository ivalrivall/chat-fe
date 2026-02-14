<script setup lang="ts">
import { ref } from "vue";
import useStore from "@src/store/store";
import { ForwardIcon } from "@heroicons/vue/24/outline";

let SkipLinkFocused = ref(false);

const store = useStore();
</script>

<template>
  <div class="mb-7 h-7 xs:hidden md:block">
    <a
      href="#mainContent"
      title="Skip to main content"
      class="outline-none"
      :class="{
        absolute: !SkipLinkFocused,
        'right-2500': !SkipLinkFocused,
      }"
      @blur="SkipLinkFocused = false"
      @focus="SkipLinkFocused = true"
    >
      <ForwardIcon class="w-7 h-6 text-indigo-300" />
    </a>

    <button
      aria-label="Rata logo"
      :class="{ hidden: SkipLinkFocused }"
      class="outline-none"
    >
      <img
        v-if="!store.settings.darkMode"
        src="/logo/rata-red.jpg"
        class="h-7 w-auto object-contain"
        alt="Rata logo"
      />
      <img
        v-else
        src="/logo/rata-white.png"
        class="h-7 w-auto object-contain"
        alt="Rata logo"
      />
    </button>
  </div>
</template>
