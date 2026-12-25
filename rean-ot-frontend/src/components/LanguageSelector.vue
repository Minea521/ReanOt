<script setup lang="ts">
import { useLangStore } from '../stores/useLang';

const langStore = useLangStore();
</script>

<template>
  <div class="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 p-1 shadow-sm">
    <button
      type="button"
      @click="langStore.setLang('en')"
      :class="[
        'flex items-center space-x-1 rounded px-2 py-1 text-xs font-semibold transition-all',
        langStore.currentLang === 'en'
          ? 'bg-blue-600 text-white shadow-xs'
          : 'text-gray-600 hover:text-gray-900'
      ]"
      aria-label="Switch to English"
    >
      <span>🇬🇧</span>
      <span>EN</span>
    </button>
    <button
      type="button"
      @click="langStore.setLang('km')"
      :class="[
        'flex items-center space-x-1 rounded px-2 py-1 text-xs font-semibold transition-all',
        langStore.currentLang === 'km'
          ? 'bg-blue-600 text-white shadow-xs'
          : 'text-gray-600 hover:text-gray-900'
      ]"
      aria-label="Switch to Khmer"
    >
      <span>🇰🇭</span>
      <span>ខ្មែរ</span>
    </button>
  </div>
</template>
