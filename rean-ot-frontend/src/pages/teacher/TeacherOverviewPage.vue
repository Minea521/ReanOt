<script setup lang="ts">
import { onMounted, ref } from "vue";
import {
    DollarSign as DollarSignIcon,
    Users as UsersIcon,
    BookOpen as BookOpenIcon,
    Star as StarIcon,
    Plus as PlusIcon,
    Calendar as CalendarIcon,
} from "lucide-vue-next";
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
    totalEarnings: number;
};

type StatItem = {
  label: string;
  value: string;
  change: string;
  icon: typeof DollarSignIcon;
  color: string;
};

const stats = ref<[StatItem, StatItem, StatItem, StatItem]>([
  {
    label: "Total Earnings",
    value: "$0",
    change: "",
    icon: DollarSignIcon,
    color: "bg-green-100 text-green-600",
  },
  {
    label: "Active Students",
    value: "0",
    change: "",
    icon: UsersIcon,
    color: "bg-blue-100 text-blue-600",
  },
  {
    label: "Published Courses",
    value: "0",
    change: "",
    icon: BookOpenIcon,
    color: "bg-purple-100 text-purple-600",
  },
  {
    label: "Avg. Rating",
    value: "—",
    change: "",
    icon: StarIcon,
    color: "bg-amber-100 text-amber-600",
  },
]);

function computeStats() {
  const courses = myCourses.value;
  if (!courses.length) return;

  // Total students
  const totalStudents = courses.reduce((sum, c) => sum + c.studentCount, 0);

  // Earnings: running totals of confirmed payments, kept per course by the backend
  const totalEarnings = courses.reduce((sum, c) => sum + c.totalEarnings, 0);

  // Average rating (only courses with rating > 0)
  const ratedCourses = courses.filter((c) => c.rating > 0);
  const avgRating = ratedCourses.length
    ? ratedCourses.reduce((sum, c) => sum + c.rating, 0) / ratedCourses.length
    : null;

  // Update stats
  stats.value[0].value = `$${totalEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  stats.value[1].value = totalStudents.toLocaleString();
  stats.value[2].value = courses.length.toString();
  stats.value[3].value = avgRating ? avgRating.toFixed(1) : '—';
}

const myCourses = ref<TeacherCourseRow[]>([]);
const listingsFromApi = ref(false);

onMounted(async () => {
    try {
        const r = await apiFetch("/api/courses/my-listings");
        if (!r.ok) {
            // API error, treat as no courses
            return;
        }
        const list = (await r.json()) as Array<{
            id: string;
            title: string;
            rating: number;
            studentCount: number;
            thumbnailGradient: string;
            hasThumbnailImage: boolean;
            price: number;
            teacherEarnings: number;
        }>;
        if (!list?.length) {
            // No courses found
            computeStats();
            return;
        }
        listingsFromApi.value = true;
        myCourses.value = list.map((c) => ({
            id: c.id,
            title: c.title,
            rating: c.rating,
            studentCount: c.studentCount,
            thumbnailGradient: c.thumbnailGradient,
            hasThumbnailImage: c.hasThumbnailImage,
            price: c.price,
            // Teacher's share of confirmed sales
            totalEarnings: Number(c.teacherEarnings) || 0,
        }));
        computeStats();
    } catch {
        // Network or unexpected error, treat as no courses
        computeStats();
    }
});

function revenueLabel(c: TeacherCourseRow) {
    return `$${c.totalEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

</script>

<template>
    <div class="space-y-8">
        <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div v-for="(stat, idx) in stats" :key="idx"
                class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
                <div class="mb-4 flex items-center justify-between">
                    <div :class="['flex h-12 w-12 items-center justify-center rounded-xl', stat.color]">
                        <component :is="stat.icon" class="h-6 w-6" />
                    </div>
                </div>
                <p class="mb-1 text-xs font-black text-gray-400 uppercase tracking-widest">{{ stat.label }}</p>
                <p class="text-2xl font-black text-gray-900">{{ stat.value }}</p>
            </div>
        </div>

        <div class="grid gap-8 lg:grid-cols-3">
            <div class="space-y-4 lg:col-span-3">
                
                <!-- Section Header with Inline Actions -->
                <div class="flex items-center justify-between">
                    <h2 class="text-xl font-black text-gray-900 uppercase tracking-tight">Active Listings</h2>
                    
                    <div class="flex items-center gap-4">
                        <router-link to="/teacher/courses"
                            class="text-xs font-black uppercase text-emerald-600 hover:text-emerald-700 tracking-widest">
                            Manage all
                        </router-link>
                        
                        <router-link to="/teacher/create-course" class="inline-flex items-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black uppercase tracking-wider text-white shadow-md shadow-emerald-100 hover:bg-emerald-700 active:scale-95 transition-all">
                            <PlusIcon class="mr-1.5 h-4 w-4" /> Create New Course
                        </router-link>
                    </div>
                </div>
                
                <!-- Course Cards Loop -->
                <div v-for="course in myCourses" :key="course.id"
                    class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-lg transition-all group">
                    <div class="flex flex-col sm:flex-row">
                        <div class="h-32 flex-shrink-0 sm:h-auto sm:w-48 relative overflow-hidden bg-gray-100">
                            <img v-if="course.hasThumbnailImage" :src="apiUrl(`/api/courses/${course.id}/thumbnail`)" 
                                 class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                            <div v-else :class="`w-full h-full bg-gradient-to-br ${course.thumbnailGradient}`"></div>
                        </div>
                        
                        <div class="flex-grow p-6">
                            <div class="mb-4 flex items-start justify-between">
                                <div>
                                    <h3 class="mb-1 font-bold text-gray-900 text-lg group-hover:text-emerald-600 transition-colors">{{ course.title }}</h3>
                                    <span class="inline-block rounded-lg bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-700 border border-emerald-100">Live</span>
                                </div>
                            </div>
                            <div class="mb-6 grid grid-cols-3 gap-4 border-y border-gray-50 py-4">
                                <div>
                                    <p class="text-[10px] font-black text-gray-400 uppercase tracking-tighter">Students</p>
                                    <p class="font-bold text-gray-900">{{ course.studentCount.toLocaleString() }}</p>
                                </div>
                                <div>
                                    <p class="text-[10px] font-black text-gray-400 uppercase tracking-tighter">Revenue</p>
                                    <p class="font-bold text-emerald-600">{{ revenueLabel(course) }}</p>
                                </div>
                                <div>
                                    <p class="text-[10px] font-black text-gray-400 uppercase tracking-tighter">Rating</p>
                                    <p class="flex items-center font-bold text-gray-900">
                                        <StarIcon class="mr-1 h-3.5 w-3.5 fill-amber-400 text-amber-400" />{{ course.rating }}
                                    </p>
                                </div>
                            </div>
                            <div class="flex gap-3">
                                <router-link :to="`/course/${course.id}`"
                                    class="rounded-xl border-2 border-gray-100 bg-white px-5 py-2 text-xs font-black uppercase text-gray-600 hover:border-emerald-200 hover:text-emerald-600 transition-all">View</router-link>
                                <router-link :to="`/teacher/manage-course/${course.id}`"
                                    class="rounded-xl bg-gray-900 px-5 py-2 text-xs font-black uppercase text-white hover:bg-black transition-all shadow-md shadow-gray-200">Manage Workspace</router-link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
