<script setup lang="ts">
import { onMounted, ref, computed } from "vue";
import {
  PlayCircle as PlayCircleIcon,
  Clock as ClockIcon,
  Search as SearchIcon,
  Filter as FilterIcon,
  BookOpen as BookOpenIcon,
  ChevronRight as ChevronIcon,
  GraduationCap as TeacherIcon,
  Star as StarIcon,
} from "lucide-vue-next";
import { useEnrollments, fetchMyEnrollments } from "@/composables/enrollments";
import { apiUrl } from "@/config";

const { enrollments, loading, error } = useEnrollments();
const searchQuery = ref("");
const filterStatus = ref("all"); // 'all', 'in-progress', 'completed'

onMounted(async () => {
  await fetchMyEnrollments();
});

const filteredEnrollments = computed(() => {
  return enrollments.value.filter((e) => {
    const matchesSearch = e.course.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
                          e.course.teacherName.toLowerCase().includes(searchQuery.value.toLowerCase());
    
    let matchesStatus = true;
    if (filterStatus.value === 'completed') matchesStatus = e.progress === 100;
    else if (filterStatus.value === 'in-progress') matchesStatus = e.progress < 100;

    return matchesSearch && matchesStatus;
  });
});
</script>

<template>
  <div class="bg-gray-50 min-h-screen py-10">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <!-- Header -->
      <div class="mb-10">
        <h1 class="text-4xl font-black text-gray-900 tracking-tight mb-2">My Learning Path</h1>
        <p class="text-gray-500 font-medium">Continue where you left off and master new skills.</p>
      </div>

      <!-- Toolbar -->
      <div class="bg-white p-4 rounded-3xl border border-gray-200 shadow-sm mb-8 flex flex-col md:flex-row gap-4">
        <div class="relative flex-grow">
          <SearchIcon class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            v-model="searchQuery"
            type="text" 
            placeholder="Search within your enrolled courses..." 
            class="w-full pl-12 pr-4 py-3 bg-gray-50 border-2 border-transparent rounded-2xl focus:outline-none focus:bg-white focus:border-blue-600 transition-all text-sm font-bold"
          />
        </div>
        <div class="flex gap-2">
          <select 
            v-model="filterStatus"
            class="px-6 py-3 bg-gray-50 border-2 border-transparent rounded-2xl text-xs font-black uppercase tracking-widest text-gray-600 focus:outline-none focus:bg-white focus:border-blue-600 transition-all cursor-pointer"
          >
            <option value="all">All Modules</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      <!-- Loading / Error -->
      <div v-if="loading" class="py-20 text-center">
        <div class="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p class="text-gray-400 font-black uppercase tracking-widest text-xs">Syncing your trajectory...</p>
      </div>

      <div v-else-if="error" class="bg-red-50 p-6 rounded-3xl border border-red-100 text-center">
        <p class="text-red-600 font-bold">{{ error }}</p>
        <button @click="fetchMyEnrollments" class="mt-4 text-xs font-black uppercase text-red-700 underline">Try Again</button>
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredEnrollments.length === 0" class="bg-white rounded-[40px] p-20 text-center border-2 border-dashed border-gray-200">
        <div class="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <BookOpenIcon class="w-10 h-10 text-gray-300" />
        </div>
        <h3 class="text-2xl font-black text-gray-900 mb-2">No courses found</h3>
        <p class="text-gray-500 mb-8 max-w-sm mx-auto">Adjust your filters or explore our full catalog to start learning something new today.</p>
        <router-link to="/courses" class="px-10 py-4 bg-blue-600 text-white font-black rounded-2xl uppercase tracking-widest text-xs shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all">Explore Catalog</router-link>
      </div>

      <!-- Grid -->
      <div v-else class="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        <div v-for="e in filteredEnrollments" :key="e.id"
             class="bg-white rounded-[32px] border border-gray-200 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 overflow-hidden flex flex-col group">
          
          <div class="h-52 relative overflow-hidden bg-gray-100">
            <img v-if="e.course.hasThumbnailImage" :src="apiUrl(`/api/courses/${e.course.id}/thumbnail`)" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
            <div v-else :class="['w-full h-full bg-gradient-to-br', e.course.thumbnailGradient]"></div>
            
            <!-- Category Badge -->
            <div class="absolute top-4 left-4">
              <span class="px-3 py-1 bg-white/90 backdrop-blur-md rounded-lg text-[10px] font-black uppercase tracking-widest text-gray-900 shadow-sm">
                {{ e.course.category }}
              </span>
            </div>

            <!-- Progress Overlay -->
            <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
              <router-link :to="`/lesson/${e.course.id}`" 
                           class="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-2xl transform scale-75 group-hover:scale-100 transition-transform duration-500">
                <PlayCircleIcon class="w-8 h-8 text-blue-600" />
              </router-link>
            </div>
          </div>

          <div class="p-8 flex-grow flex flex-col">
            <div class="flex justify-between items-start mb-4">
              <h3 class="font-black text-gray-900 text-xl leading-tight group-hover:text-blue-600 transition-colors line-clamp-2">
                {{ e.course.title }}
              </h3>
            </div>

            <div class="flex items-center gap-3 mb-6">
              <div class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                <TeacherIcon class="w-4 h-4 text-gray-400" />
              </div>
              <p class="text-xs font-bold text-gray-500 uppercase tracking-tighter">{{ e.course.teacherName }}</p>
            </div>

            <div class="mt-auto pt-6 border-t border-gray-50">
              <div class="flex justify-between items-end mb-3">
                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Module Progress</p>
                <p class="text-sm font-black text-blue-600">{{ e.progress }}%</p>
              </div>
              <div class="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden p-0.5 border border-gray-50">
                <div 
                  class="bg-blue-600 h-full rounded-full transition-all duration-1000 shadow-[0_0_12px_rgba(37,99,235,0.4)]"
                  :style="{ width: `${e.progress}%` }"
                ></div>
              </div>
              
              <div class="mt-8 flex gap-3">
                <router-link 
                  :to="`/lesson/${e.course.id}`"
                  class="flex-grow flex items-center justify-center gap-2 px-6 py-3.5 bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-black transition-all shadow-xl shadow-gray-200"
                >
                  Resume <ChevronIcon class="w-3 h-3" />
                </router-link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
select {
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 1rem center;
  background-size: 1em;
}
</style>
