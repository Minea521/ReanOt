<script setup lang="ts">
import { ref } from "vue";
import {
  Star as StarIcon,
  MessageSquare as MessageSquareIcon,
  ThumbsUp as ThumbsUpIcon,
} from "lucide-vue-next";

const activeFilter = ref<"all" | "pending" | "replied">("all");

const reviews = [
  {
    id: "1",
    student: "Sokha M.",
    avatar: "S",
    course: "Intro to Vue.js for Beginners",
    rating: 5,
    comment:
      "Excellent course! Chan Dara explains concepts very clearly. The practical examples really helped me understand Vue 3.",
    date: "2 days ago",
    replied: false,
    helpful: 12,
  },
  {
    id: "2",
    student: "Vireak T.",
    avatar: "V",
    course: "Intro to Vue.js for Beginners",
    rating: 4,
    comment:
      "Great content overall. Would love more exercises at the end of each lesson.",
    date: "1 week ago",
    replied: true,
    helpful: 8,
  },
  {
    id: "3",
    student: "Bopha K.",
    avatar: "B",
    course: "Mastering React & Tailwind",
    rating: 5,
    comment:
      "Best React course I have found! Clear explanations and very practical projects.",
    date: "2 weeks ago",
    replied: false,
    helpful: 15,
  },
];

const filtered = () => {
  if (activeFilter.value === "pending")
    return reviews.filter((r) => !r.replied);
  if (activeFilter.value === "replied") return reviews.filter((r) => r.replied);
  return reviews;
};

const avgRating = (
  reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
).toFixed(1);
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h2 class="text-2xl font-bold text-gray-900">Student Reviews</h2>
      <div
        class="flex items-center bg-white border border-gray-200 rounded-xl px-4 py-2 shadow-sm"
      >
        <StarIcon class="w-5 h-5 text-amber-400 fill-amber-400 mr-2" />
        <span class="text-2xl font-bold text-gray-900 mr-1">{{
          avgRating
        }}</span>
        <span class="text-sm text-gray-500">/ 5.0</span>
      </div>
    </div>

    <div class="flex gap-2">
      <button
        v-for="f in ['all', 'pending', 'replied']"
        :key="f"
        @click="activeFilter = f as any"
        :class="[
          'px-4 py-2 rounded-lg font-medium text-sm transition-colors capitalize',
          activeFilter === f
            ? 'bg-blue-600 text-white'
            : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50',
        ]"
      >
        {{ f }}
      </button>
    </div>

    <div class="space-y-4">
      <div
        v-for="review in filtered()"
        :key="review.id"
        class="bg-white rounded-xl border border-gray-200 shadow-sm p-6"
      >
        <div class="flex items-start justify-between mb-3">
          <div class="flex items-center">
            <div
              class="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold mr-3"
            >
              {{ review.avatar }}
            </div>
            <div>
              <p class="font-bold text-gray-900">{{ review.student }}</p>
              <p class="text-xs text-gray-500">
                {{ review.course }} • {{ review.date }}
              </p>
            </div>
          </div>
          <div class="flex">
            <StarIcon
              v-for="i in 5"
              :key="i"
              :class="[
                'w-4 h-4',
                i <= review.rating
                  ? 'text-amber-400 fill-amber-400'
                  : 'text-gray-200 fill-gray-200',
              ]"
            />
          </div>
        </div>
        <p class="text-gray-700 text-sm mb-4">{{ review.comment }}</p>
        <div class="flex items-center justify-between">
          <div class="flex items-center text-xs text-gray-500">
            <ThumbsUpIcon class="w-3.5 h-3.5 mr-1" /> {{ review.helpful }} found
            helpful
          </div>
          <div>
            <span
              v-if="review.replied"
              class="text-xs text-green-600 font-medium bg-green-50 px-2.5 py-1 rounded-full"
              >✓ Replied</span
            >
            <button
              v-else
              class="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700"
            >
              <MessageSquareIcon class="w-3.5 h-3.5 mr-1" /> Reply
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
