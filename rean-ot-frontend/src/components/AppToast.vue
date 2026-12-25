<script setup lang="ts">
import { Check, X } from "lucide-vue-next";

defineProps<{
  show: boolean;
  message: string;
  type?: "success" | "error";
}>();

const emit = defineEmits<{
  (e: "close"): void;
}>();
</script>

<template>
  <Transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="transform translate-y-0 translate-x-10 opacity-0 scale-95"
    enter-to-class="transform translate-y-0 translate-x-0 opacity-100 scale-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="transform translate-y-0 translate-x-0 opacity-100 scale-100"
    leave-to-class="transform translate-y-0 translate-x-10 opacity-0 scale-95"
  >
    <div 
      v-if="show" 
      class="fixed top-6 right-6 z-[120] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-md transition-all"
      :class="[
        type === 'error' 
          ? 'bg-red-900/90 text-white border-red-500/40 shadow-red-900/20' 
          : 'bg-emerald-900/90 text-white border-emerald-500/40 shadow-emerald-900/20'
      ]"
    >
      <!-- Success Green Checkmark -->
      <div 
        v-if="type !== 'error'" 
        class="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex-shrink-0"
      >
        <Check class="h-3.5 w-3.5 stroke-[3]" />
      </div>

      <!-- Error Red Cross -->
      <div 
        v-else 
        class="flex h-5 w-5 items-center justify-center rounded-full bg-red-500/20 text-red-400 border border-red-500/30 flex-shrink-0"
      >
        <X class="h-3.5 w-3.5 stroke-[3]" />
      </div>

      <span class="text-xs font-black uppercase tracking-widest">{{ message }}</span>
      <button @click="emit('close')" class="ml-2 text-white/60 hover:text-white font-bold text-xs">✕</button>
    </div>
  </Transition>
</template>