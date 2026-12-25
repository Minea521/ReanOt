<script setup lang="ts">
import { onMounted, ref, computed } from 'vue';
import { 
  PlayCircle as PlayCircleIcon, 
  Clock as ClockIcon, 
  CheckCircle as CheckCircleIcon, 
  Bookmark as BookmarkIcon, 
  Plus as PlusIcon,
  Search as SearchIcon,
  Filter as FilterIcon,
  MoreVertical as MoreIcon,
  Star as StarIcon,
  Users as UsersIcon
} from 'lucide-vue-next';
import { apiFetch } from "../../composables/api";
import { apiUrl } from "../../config";

type TeacherCourseRow = {
    id: string;
    title: string;
    rating: number;
    studentCount: number;
    thumbnailGradient: string;
    hasThumbnailImage: boolean;
    price: number;
    status: string;
};

const courses = ref<TeacherCourseRow[]>([]);
const loading = ref(true);
const searchQuery = ref('');
const statusFilter = ref('all');

onMounted(async () => {
    await fetchCourses();
});

async function fetchCourses() {
    loading.value = true;
    try {
        const res = await apiFetch("/api/courses/my-listings");
        if (res.ok) {
            courses.value = await res.json();
        }
    } catch (e) {
        console.error("Failed to fetch teacher courses:", e);
    } finally {
        loading.value = false;
    }
}

const filteredCourses = computed(() => {
    return courses.value.filter(c => {
        const matchesSearch = c.title.toLowerCase().includes(searchQuery.value.toLowerCase());
        const matchesStatus = statusFilter.value === 'all' || c.status === statusFilter.value;
        return matchesSearch && matchesStatus;
    });
});

const stats = computed(() => {
    return {
        total: courses.value.length,
        published: courses.value.filter(c => c.status === 'published').length,
        draft: courses.value.filter(c => c.status === 'draft').length
    };
});
</script>

<template>
  <div class="bg-gray-50 min-h-screen py-8">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 class="text-3xl font-bold text-gray-900 mb-2">My Course Listings</h1>
          <p class="text-gray-600">Manage and track your published educational content</p>
        </div>
        <router-link to="/teacher/create-course" class="inline-flex items-center justify-center px-6 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-900/10">
          <PlusIcon class="w-5 h-5 mr-2" />
          Create New Course
        </router-link>
      </div>

      <!-- Filters & Stats Summary -->
      <div class="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
        <div class="lg:col-span-3 bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row gap-4">
          <div class="relative flex-grow">
            <SearchIcon class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input v-model="searchQuery" type="text" placeholder="Search your courses..." 
                   class="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-sm" />
          </div>
          <div class="flex gap-2">
            <select v-model="statusFilter" class="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500">
              <option value="all">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>
          </div>
        </div>
        <div class="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-around">
          <div class="text-center">
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total</p>
            <p class="text-xl font-bold text-gray-900">{{ stats.total }}</p>
          </div>
          <div class="h-8 w-px bg-gray-100"></div>
          <div class="text-center">
            <p class="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Live</p>
            <p class="text-xl font-bold text-gray-900">{{ stats.published }}</p>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center py-20">
        <div class="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p class="text-gray-500 font-medium">Fetching your catalog...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredCourses.length === 0" class="bg-white rounded-3xl p-16 text-center border border-gray-200 shadow-sm">
        <div class="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <BookmarkIcon class="w-10 h-10 text-gray-300" />
        </div>
        <h3 class="text-2xl font-bold text-gray-900 mb-2">No courses found</h3>
        <p class="text-gray-600 mb-8 max-w-md mx-auto">You haven't created any courses that match your current filters. Ready to share your knowledge?</p>
        <router-link to="/teacher/create-course" class="inline-block px-8 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-900/20">
          Get Started Today
        </router-link>
      </div>

      <!-- Course Grid -->
      <div v-else class="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        <div v-for="course in filteredCourses" :key="course.id"
          class="bg-white rounded-3xl border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all overflow-hidden flex flex-col group">
          
          <!-- Thumbnail Container -->
          <div class="h-44 relative overflow-hidden bg-gray-100">
            <template v-if="course.hasThumbnailImage">
              <img :src="apiUrl(`/api/courses/${course.id}/thumbnail`)" class="w-full h-full object-cover transition-transform group-hover:scale-105 duration-500" />
            </template>
            <div v-else :class="['w-full h-full bg-gradient-to-br', course.thumbnailGradient || 'from-emerald-400 to-teal-600']"></div>
            
            <div class="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors"></div>
            <div class="absolute top-4 left-4">
              <span :class="['px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest shadow-sm', 
                            course.status === 'published' ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white']">
                {{ course.status }}
              </span>
            </div>
          </div>

          <div class="p-6 flex-grow flex flex-col">
            <div class="flex justify-between items-start mb-2">
              <h3 class="font-bold text-gray-900 text-lg leading-tight group-hover:text-emerald-600 transition-colors">{{ course.title }}</h3>
            </div>
            
            <div class="flex items-center gap-4 mb-6">
              <div class="flex items-center text-xs font-bold text-gray-500">
                <UsersIcon class="w-3.5 h-3.5 mr-1.5 text-emerald-500" />
                {{ course.studentCount.toLocaleString() }} Students
              </div>
              <div class="flex items-center text-xs font-bold text-gray-500">
                <StarIcon class="w-3.5 h-3.5 mr-1.5 text-amber-400 fill-amber-400" />
                {{ course.rating }}
              </div>
            </div>

            <div class="mt-auto space-y-3">
              <div class="flex justify-between items-center py-3 border-t border-gray-50">
                <p class="text-sm font-black text-gray-900">${{ course.price }}</p>
                <div class="flex gap-2">
                  <router-link :to="`/course/${course.id}`" class="p-2 text-gray-400 hover:text-emerald-600 transition-colors">
                    <PlayCircleIcon class="w-5 h-5" />
                  </router-link>
                  <router-link :to="`/teacher/manage-course/${course.id}`" class="px-4 py-2 bg-gray-900 text-white text-xs font-bold rounded-lg hover:bg-black transition-colors">
                    Manage
                  </router-link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
    width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
    background: #e2e8f0;
    border-radius: 10px;
}
</style>
