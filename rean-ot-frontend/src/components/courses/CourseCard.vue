<script setup lang="ts">
import { Clock3, Star, Users } from "lucide-vue-next";
import { apiUrl } from "../../config";
import { useLangStore } from "../../stores/useLang";

const langStore = useLangStore();

const props = withDefaults(
  defineProps<{
    id: string;
    title: string;
    teacher: string;
    price: number;
    rating: number;
    thumbnailGradient: string;
    duration: string;
    studentCount: number;
    category: string;
    courseType?: string;
    hasThumbnailImage?: boolean;
  }>(),
  { hasThumbnailImage: false, courseType: 'recorded' },
);

function thumbnailUrl(): string {
  return apiUrl(`/api/courses/${encodeURIComponent(props.id)}/thumbnail`);
}
</script>

<template>
  <RouterLink v-slot="{ navigate }" :to="`/course/${id}`" custom>
    <article
      role="link"
      tabindex="0"
      class="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
      @click="navigate"
      @keydown.enter.prevent="() => void navigate()"
      @keydown.space.prevent="() => void navigate()"
    >
      <div class="relative h-40 w-full overflow-hidden bg-gray-900">
        <!-- Case 1: Gradient fallback (always underneath) -->
        <div
          :class="[
            'pointer-events-none absolute inset-0 z-0 bg-gradient-to-br transition-opacity duration-500',
            thumbnailGradient,
            hasThumbnailImage ? 'opacity-0' : 'opacity-100',
          ]"
        />

        <!-- Case 2: Thumbnail image -->
        <img
          v-if="hasThumbnailImage"
          :src="thumbnailUrl()"
          class="pointer-events-none absolute inset-0 z-[1] h-full w-full object-cover"
          alt="Course thumbnail"
        />

        <!-- Category badge -->
        <div class="pointer-events-none absolute left-3 top-3 z-[3] rounded-md bg-white/90 px-2.5 py-1 text-xs font-semibold text-gray-800 backdrop-blur-sm">
          {{ category }}
        </div>
      </div>
      
      <div class="flex flex-grow flex-col p-5">
        <h3 class="mb-2 line-clamp-2 text-lg font-bold leading-tight text-gray-900 transition-colors group-hover:text-blue-600">
          {{ title }}
        </h3>
        <p class="mb-4 flex-grow text-sm text-gray-600">
          {{ langStore.t.common.by }} <span class="font-medium text-gray-800">{{ teacher }}</span>
        </p>
        <div class="mb-4 flex items-center space-x-4 text-xs text-gray-500">
          <div class="flex items-center">
            <Clock3 class="mr-1.5 h-4 w-4 text-gray-400" />{{ duration }}
          </div>
          <div class="flex items-center">
            <Users class="mr-1.5 h-4 w-4 text-gray-400" />{{ studentCount.toLocaleString() }} {{ langStore.t.common.students }}
          </div>
        </div>
        <div class="mt-auto flex items-center justify-between border-t border-gray-100 pt-4">
          <div class="flex items-center">
            <template v-if="rating > 0">
              <Star class="mr-1 h-4 w-4 fill-amber-400 text-amber-400" />
              <span class="text-sm font-medium text-gray-900">{{ rating.toFixed(1) }}</span>
            </template>
            <template v-else>
              <span class="text-sm text-gray-400">No ratings</span>
            </template>
          </div>
          <div class="text-lg font-bold text-blue-600">
            {{ price === 0 ? langStore.t.common.free : `$${price.toFixed(2)}` }}
          </div>
        </div>
      </div>
    </article>
  </RouterLink>
</template>