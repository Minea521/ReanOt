<script setup lang="ts">
import { onMounted, computed } from "vue";
import {
  PlayCircle as PlayCircleIcon,
  Clock as ClockIcon,
  BookOpen as BookOpenIcon,
  TrendingUp as TrendingUpIcon,
  Award as AwardIcon,
  ChevronRight as ChevronIcon,
} from "lucide-vue-next";
import { useAuth } from "@/composables/useAuth";
import { useEnrollments, fetchMyEnrollments } from "@/composables/enrollments";
import { apiUrl } from "@/config";
import { useLangStore } from "@/stores/useLang";

const langStore = useLangStore();
const { user } = useAuth();
const { enrollments, loading } = useEnrollments();

onMounted(async () => {
  await fetchMyEnrollments();
});

const latestTwo = computed(() => {
  return enrollments.value.slice(0, 2);
});

const stats = computed(() => [
  {
    label: langStore.t.studentDashboard.coursesEnrolled,
    value: enrollments.value.length.toString(),
    icon: BookOpenIcon,
    color: "bg-blue-100 text-blue-600",
  },
  {
    label: langStore.t.studentDashboard.progressAvg,
    value: enrollments.value.length 
      ? Math.round(enrollments.value.reduce((s, e) => s + e.progress, 0) / enrollments.value.length) + "%"
      : "0%",
    icon: TrendingUpIcon,
    color: "bg-green-100 text-green-600",
  },
  {
    label: langStore.t.studentDashboard.completed,
    value: enrollments.value.filter(e => e.progress === 100).length.toString(),
    icon: AwardIcon,
    color: "bg-purple-100 text-purple-600",
  }
]);
</script>

<template>
  <div class="space-y-8">
    <!-- Welcome Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-black text-gray-900">
          {{ langStore.t.studentDashboard.welcomeBack }}, {{ user?.name }}!
        </h1>
      </div>
      <div v-if="loading" class="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      <div
        v-for="(stat, idx) in stats"
        :key="idx"
        class="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{{ stat.label }}</p>
            <p class="text-2xl font-black text-gray-900">{{ stat.value }}</p>
          </div>
          <div
            :class="[
              'w-12 h-12 rounded-xl flex items-center justify-center',
              stat.color,
            ]"
          >
            <component :is="stat.icon" class="w-6 h-6" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid lg:grid-cols-3 gap-8">
      <!-- Continue Learning -->
      <div class="lg:col-span-3 space-y-6">
        <div class="flex justify-between items-center">
          <h2 class="text-xl font-bold text-gray-900 flex items-center">
             {{ langStore.t.studentDashboard.recentActivity }}
          </h2>
          <router-link
            to="/student/courses"
            class="text-xs font-black uppercase text-blue-600 hover:text-blue-700 tracking-widest flex items-center"
          >
            {{ langStore.t.studentDashboard.manageCourses }} <ChevronIcon class="w-3 h-3 ml-1" />
          </router-link>
        </div>

        <div v-if="enrollments.length === 0 && !loading" class="bg-blue-50 rounded-3xl p-12 text-center border border-blue-100">
          <div class="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
            <BookOpenIcon class="w-8 h-8 text-blue-500" />
          </div>
          <h3 class="text-lg font-bold text-blue-900">{{ langStore.t.studentDashboard.noEnrollmentsTitle }}</h3>
          <p class="text-blue-700/70 text-sm mt-2 mb-6">{{ langStore.t.studentDashboard.noEnrollmentsDesc }}</p>
          <router-link to="/courses" class="px-6 py-3 bg-blue-600 text-white font-black rounded-xl text-xs uppercase tracking-widest shadow-lg shadow-blue-200">
            {{ langStore.t.studentDashboard.browseCatalog }}
          </router-link>
        </div>

        <div
          v-for="e in latestTwo"
          :key="e.id"
          class="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden group hover:shadow-xl transition-all"
        >
          <div class="flex flex-col sm:flex-row">
            <div class="sm:w-56 h-40 sm:h-auto relative overflow-hidden bg-gray-100">
              <img v-if="e.course.hasThumbnailImage" :src="apiUrl(`/api/courses/${e.course.id}/thumbnail`)" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              <div v-else :class="['w-full h-full bg-gradient-to-br', e.course.thumbnailGradient]"></div>
              
              <div class="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                <div class="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                  <PlayCircleIcon class="w-7 h-7 text-blue-600" />
                </div>
              </div>
            </div>
            <div class="flex-grow p-6">
              <div class="flex justify-between items-start mb-4">
                <div>
                  <span class="text-[10px] font-black text-blue-600 uppercase tracking-widest">{{ e.course.category }}</span>
                  <h3 class="font-black text-gray-900 text-lg group-hover:text-blue-600 transition-colors leading-tight mt-1">
                    {{ e.course.title }}
                  </h3>
                  <p class="text-xs font-bold text-gray-500 mt-1">
                    {{ langStore.t.studentDashboard.instructor }}: {{ e.course.teacherName }}
                  </p>
                </div>
                <div class="text-right">
                  <span class="text-sm font-black text-blue-600">{{ e.progress }}%</span>
                </div>
              </div>
              
              <div class="mb-6">
                <div class="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div
                    class="bg-blue-600 h-full transition-all duration-500"
                    :style="{ width: `${e.progress}%` }"
                  ></div>
                </div>
              </div>
              
              <div class="flex items-center justify-between pt-4 border-t border-gray-50">
                <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center">
                  <ClockIcon class="w-3 h-3 mr-1" /> {{ e.course.duration }} {{ langStore.t.studentDashboard.totalDuration }}
                </p>
                <router-link
                  :to="`/lesson/${e.course.id}`"
                  class="px-6 py-2.5 bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-black transition-all shadow-md shadow-gray-200"
                >
                  {{ langStore.t.studentDashboard.resumeLearning }}
                </router-link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>