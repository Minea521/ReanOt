<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { Search as SearchIcon, Eye as EyeIcon, Trash2 as TrashIcon, RefreshCw as RefreshIcon } from 'lucide-vue-next';
import { apiFetch } from '../../composables/api';

interface ManagedCourse {
  id: string;
  title: string;
  teacherName: string;
  category: string;
  price: number;
  studentCount: number;
  status: string;
  createdAt: string;
}

const search = ref('');
const filter = ref('all');
const courses = ref<ManagedCourse[]>([]);
const loading = ref(false);
const error = ref('');

const fetchCourses = async () => {
  loading.value = true;
  error.value = '';
  try {
    const res = await apiFetch('/api/courses/admin/all?limit=100');
    if (!res.ok) throw new Error('Failed to fetch courses');
    const data = await res.json();
    courses.value = data.data;
  } catch (err: any) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
};

const deleteCourse = async (course: ManagedCourse) => {
  if (!confirm(`Are you sure you want to delete "${course.title}"? This action cannot be undone.`)) return;
  
  try {
    const res = await apiFetch(`/api/courses/admin/${course.id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to delete course');
    courses.value = courses.value.filter(c => c.id !== course.id);
  } catch (err: any) {
    alert(err.message);
  }
};

const viewCourse = (id: string) => {
  window.open(`/course/${id}`, '_blank');
};

onMounted(fetchCourses);

const filtered = computed(() => {
    return courses.value.filter(c => {
        const matchesStatus = filter.value === 'all' || c.status === filter.value;
        const matchesSearch = c.title.toLowerCase().includes(search.value.toLowerCase()) || 
                             c.teacherName.toLowerCase().includes(search.value.toLowerCase());
        return matchesStatus && matchesSearch;
    });
});

const statusStyle = (s: string) => {
    switch (s) {
        case 'published': return 'bg-green-100 text-green-700';
        case 'draft': return 'bg-yellow-100 text-yellow-700';
        case 'archived': return 'bg-gray-100 text-gray-700';
        default: return 'bg-blue-100 text-blue-700';
    }
};
</script>

<template>
    <div class="space-y-6">
        <div class="flex items-center justify-between">
            <h2 class="text-2xl font-black text-gray-900">Course Directory</h2>
            <div class="flex items-center gap-4">
                <span class="text-sm font-bold text-gray-500 uppercase tracking-wider">{{ filtered.length }} courses listed</span>
                <button @click="fetchCourses" :disabled="loading" class="p-2 text-gray-400 hover:text-blue-600 transition-colors">
                    <RefreshIcon class="w-5 h-5" :class="{ 'animate-spin': loading }" />
                </button>
            </div>
        </div>

        <div v-if="error" class="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-bold">
            ⚠️ Error: {{ error }}
        </div>

        <div class="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
            <div class="relative flex-grow max-w-md">
                <SearchIcon class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input v-model="search" type="text" placeholder="Search courses or instructors..."
                    class="block w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" />
            </div>
            <select v-model="filter"
                class="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium text-gray-700">
                <option value="all">All Availability</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
            </select>
        </div>

        <div class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full text-sm text-left">
                    <thead class="bg-gray-50 border-b border-gray-200">
                        <tr>
                            <th class="px-6 py-4 text-xs font-black text-gray-400 uppercase tracking-widest">Course Title</th>
                            <th class="px-6 py-4 text-xs font-black text-gray-400 uppercase tracking-widest">Instructor</th>
                            <th class="px-6 py-4 text-xs font-black text-gray-400 uppercase tracking-widest">Category</th>
                            <th class="px-6 py-4 text-xs font-black text-gray-400 uppercase tracking-widest">Price</th>
                            <th class="px-6 py-4 text-xs font-black text-gray-400 uppercase tracking-widest">Status</th>
                            <th class="px-6 py-4 text-right text-xs font-black text-gray-400 uppercase tracking-widest">Management</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        <tr v-if="loading && filtered.length === 0">
                            <td colspan="6" class="px-6 py-12 text-center text-gray-400 font-medium animate-pulse">
                                Syncing global course catalog...
                            </td>
                        </tr>
                        <tr v-else-if="filtered.length === 0" class="bg-white">
                            <td colspan="6" class="px-6 py-12 text-center text-gray-400">
                                No courses match your current filter parameters.
                            </td>
                        </tr>
                        <tr v-for="course in filtered" :key="course.id" class="hover:bg-gray-50 transition-colors">
                            <td class="px-6 py-4">
                                <p class="font-bold text-gray-900">{{ course.title }}</p>
                                <p class="text-[10px] text-gray-400 font-black uppercase tracking-tight">{{ course.studentCount }} enrollments</p>
                            </td>
                            <td class="px-6 py-4">
                                <span class="text-gray-700 font-medium">{{ course.teacherName }}</span>
                            </td>
                            <td class="px-6 py-4 text-gray-500 font-medium">{{ course.category }}</td>
                            <td class="px-6 py-4 font-black text-gray-900">${{ course.price }}</td>
                            <td class="px-6 py-4">
                                <span :class="['text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider', statusStyle(course.status)]">
                                    {{ course.status }}
                                </span>
                            </td>
                            <td class="px-6 py-4 text-right">
                                <div class="flex justify-end gap-2">
                                    <button @click="viewCourse(course.id)" class="inline-flex items-center px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-2xs">
                                        <EyeIcon class="w-3.5 h-3.5 mr-1.5 text-gray-400" />
                                        View
                                    </button>
                                    <button @click="deleteCourse(course)" class="inline-flex items-center px-3 py-1.5 rounded-lg border border-rose-100 text-xs font-bold text-rose-600 bg-white hover:bg-rose-50 transition-colors shadow-2xs">
                                        <TrashIcon class="w-3.5 h-3.5 mr-1.5" />
                                        Delete
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</template>
