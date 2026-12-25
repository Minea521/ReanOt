<script setup lang="ts">
import { BookOpen, GraduationCap, Star, Users } from "lucide-vue-next";
defineProps<{
  id: string;
  name: string;
  subjects: string[];
  /** Average of the teacher's reviewed courses; 0 = no reviews yet. */
  rating: number;
  courseCount: number;
  studentCount: number;
  avatarInitials: string;
  avatarColor: string;
  bio: string;
  avatarUrl?: string;
}>();
</script>

<template>
  <div class="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
    <div class="mb-4 flex items-start justify-between">
      <div class="flex min-w-0 items-center space-x-4">
        <!-- Profile Avatar Ring Block -->
        <div
          class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full text-xl font-bold text-white aspect-square shadow-inner"
          :class="!avatarUrl ? (avatarColor || 'bg-blue-600') : ''"
        >
          <!-- Show image tag if the file URL signature is fetched -->
          <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover" />
          <!-- Show backup text initials otherwise -->
          <span v-else>{{ avatarInitials }}</span>
        </div>
        
        <div class="min-w-0">
          <h3 class="text-lg font-bold text-gray-900 truncate">{{ name }}</h3>
          <div class="mt-0.5 flex items-center text-sm text-gray-500">
            <Star class="mr-1 h-4 w-4" :class="rating > 0 ? 'fill-amber-400 text-amber-400' : 'text-gray-300'" />
            <span v-if="rating > 0" class="font-medium text-gray-900">{{ rating.toFixed(1) }}</span>
            <span v-else>No ratings yet</span>
          </div>
        </div>
      </div>
    </div>
    <div class="mb-4 flex gap-4 text-sm text-gray-600">
      <span class="inline-flex items-center"><GraduationCap class="mr-1.5 h-4 w-4 text-gray-400" />{{ courseCount }} course{{ courseCount === 1 ? "" : "s" }}</span>
      <span class="inline-flex items-center"><Users class="mr-1.5 h-4 w-4 text-gray-400" />{{ studentCount.toLocaleString() }} student{{ studentCount === 1 ? "" : "s" }}</span>
    </div>
    <div class="mb-4 flex-grow"><p class="mb-3 line-clamp-2 text-sm text-gray-600">{{ bio }}</p><div class="flex flex-wrap gap-2"><span v-for="(subject, index) in subjects" :key="index" class="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"><BookOpen class="mr-1 h-3 w-3" />{{ subject }}</span></div></div>
    <router-link
      :to="`/teacher/profile/${id}`"
      class="block w-full rounded-lg border-2 border-blue-600 bg-white px-4 py-2.5 text-center font-semibold text-blue-600 transition-colors hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
    >
      View Profile
    </router-link>
  </div>
</template>