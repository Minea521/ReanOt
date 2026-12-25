<script setup lang="ts">
import { BookOpen, SlidersHorizontal, Star } from "lucide-vue-next";
import type { FilterState, RatingFilter, SubjectFilter } from "../composables/teacherFilters";
import { RATING_LABELS, SUBJECT_LABELS } from "../composables/teacherFilters";

defineProps<{
  draft: FilterState;
  compact?: boolean;
  hideActions?: boolean;
  desktopInstant?: boolean;
}>();

const emit = defineEmits<{
  "select-subject": [SubjectFilter];
  "select-rating": [RatingFilter];
  clear: [];
  apply: [];
}>();

const subjectChips = Object.entries(SUBJECT_LABELS).map(([key, label]) => ({
  key: key as SubjectFilter,
  label,
}));

const ratingChips = Object.entries(RATING_LABELS).map(([key, label]) => ({
  key: key as RatingFilter,
  label,
}));

const choiceChipClass = (active: boolean) =>
  active
    ? "border-blue-600 bg-blue-600 text-white shadow-sm ring-2 ring-blue-600/20"
    : "border-gray-200 bg-white text-gray-700 hover:border-blue-200 hover:bg-blue-50/80 hover:text-blue-700";
</script>

<template>
  <div class="space-y-5">
    <div v-if="!compact" class="hidden lg:block">
      <div class="flex items-start gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <SlidersHorizontal class="h-5 w-5" />
        </div>
        <div>
          <h2 class="text-lg font-bold text-gray-900">Filters</h2>
          <p class="mt-0.5 text-sm text-gray-500">
            {{ desktopInstant ? "Updates apply instantly on desktop." : "Refine your search, then apply." }}
          </p>
        </div>
      </div>
    </div>

    <section class="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
      <div class="mb-3 flex items-center gap-2">
        <BookOpen class="h-4 w-4 text-blue-600" />
        <h3 class="text-sm font-semibold text-gray-900">Subject</h3>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="chip in subjectChips"
          :key="chip.key"
          type="button"
          class="rounded-2xl border px-3 py-1.5 text-sm font-medium transition-all"
          :class="choiceChipClass(draft.subject === chip.key)"
          @click="emit('select-subject', chip.key)"
        >
          {{ chip.label }}
        </button>
      </div>
    </section>

    <section class="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
      <div class="mb-3 flex items-center gap-2">
        <Star class="h-4 w-4 text-blue-600" />
        <h3 class="text-sm font-semibold text-gray-900">Rating</h3>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="chip in ratingChips"
          :key="chip.key"
          type="button"
          class="rounded-2xl border px-3 py-1.5 text-sm font-medium transition-all"
          :class="choiceChipClass(draft.rating === chip.key)"
          @click="emit('select-rating', chip.key)"
        >
          {{ chip.label }}
        </button>
      </div>
    </section>

    <div v-if="!hideActions && !compact" class="flex gap-2 pt-1">
      <button
        type="button"
        class="flex-1 rounded-2xl border border-gray-300 bg-white py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
        @click="emit('clear')"
      >
        Clear All
      </button>
      <button
        v-if="!desktopInstant"
        type="button"
        class="flex-[1.2] rounded-2xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
        @click="emit('apply')"
      >
        Apply Filters
      </button>
    </div>
  </div>
</template>
