<script setup>
defineProps({
  label: {
    type: String,
    required: true,
  },
});
</script>

<template>
  <div class="w-full my-7 flex items-center justify-center">
    <div
      class="w-full h-0 border-t border-dashed dark:border-gray-600 dark:bg-white/0"
    ></div>
    <p class="body-4 text-black/70 dark:text-white/70 mx-5">{{ label }}</p>
    <div
      class="w-full h-0 border-t border-dashed dark:border-gray-600 dark:bg-white/0"
    ></div>
  </div>
</template>
