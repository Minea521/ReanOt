<script setup lang="ts">
import { onMounted, computed, ref } from 'vue';
import { Users as UsersIcon, BookOpen as BookOpenIcon, TrendingUp as TrendingUpIcon, Eye, Clock } from 'lucide-vue-next';
import { useUserManagement } from '../../composables/userManagement';
import { useTeacherApplications, fetchAdminApplicationById } from '../../composables/teacher-application';
import { apiFetch } from '../../composables/api';

const { 
  totalCount: totalUsers, 
  teacherCount, 
  fetchAdminUsers,
  loading: usersLoading
} = useUserManagement();

const { 
  applications, 
  pendingCount, 
  loading: appsLoading, 
  fetchAdminApplications,
  approveApplication,
  rejectApplication
} = useTeacherApplications();

const totalCourses = ref(0);
const coursesLoading = ref(false);

const stats = computed(() => [
  { label: 'Total Users', value: totalUsers.value.toLocaleString(), icon: UsersIcon, color: 'bg-blue-100 text-blue-600' },
  { label: 'Total Courses', value: totalCourses.value.toLocaleString(), icon: BookOpenIcon, color: 'bg-purple-100 text-purple-600' },
  { label: 'Total Teachers', value: teacherCount.value.toLocaleString(), icon: TrendingUpIcon, color: 'bg-emerald-100 text-emerald-600' }
]);

const pendingApplications = computed(() => 
  applications.value.filter(app => app.status === 'pending').slice(0, 5)
);

const fetchCoursesCount = async () => {
  coursesLoading.value = true;
  try {
    const res = await apiFetch('/api/courses?limit=1');
    if (res.ok) {
      const data = await res.json();
      totalCourses.value = data.total || 0;
    }
  } catch (err) {
    console.error('Failed to fetch courses count:', err);
  } finally {
    coursesLoading.value = false;
  }
};

onMounted(async () => {
  await Promise.all([
    fetchAdminUsers(),
    fetchAdminApplications(),
    fetchCoursesCount()
  ]);
});

const handleApprove = async (id: string) => {
  if (!confirm('Approve this teacher application?')) return;
  try {
    await approveApplication(id);
  } catch (err: any) {
    alert(err.message);
  }
};

const handleReject = async (id: string) => {
  const notes = prompt('Please provide rejection notes:');
  if (notes === null) return;
  try {
    await rejectApplication(id, notes);
  } catch (err: any) {
    alert(err.message);
  }
};
</script>

<template>
  <div class="space-y-8">
    <!-- Stats Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      <div v-for="(stat, idx) in stats" :key="idx" class="bg-white rounded-xl p-6 border border-gray-200 shadow-sm transition-all hover:shadow-md">
        <div class="flex items-center justify-between mb-3">
          <div :class="['w-12 h-12 rounded-lg flex items-center justify-center', stat.color]">
            <component :is="stat.icon" class="w-6 h-6" />
          </div>
        </div>
        <p class="text-sm text-gray-500 font-medium mb-1">{{ stat.label }}</p>
        <div v-if="usersLoading || appsLoading || coursesLoading" class="h-8 w-16 bg-gray-100 animate-pulse rounded"></div>
        <p v-else class="text-2xl font-black text-gray-900">{{ stat.value }}</p>
      </div>
    </div>

    <!-- Pending Applications Section -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50/50">
        <h2 class="text-lg font-black text-gray-900">Pending Teacher Applications</h2>
        <span class="bg-amber-100 text-amber-700 text-xs font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
          {{ pendingCount }} pending
        </span>
      </div>
      
      <div class="divide-y divide-gray-100">
        <div v-if="appsLoading && applications.length === 0" class="px-6 py-12 text-center text-gray-400 animate-pulse">
          Syncing application registries...
        </div>
        <div v-else-if="pendingApplications.length === 0" class="px-6 py-12 text-center text-gray-400">
          No pending applications requiring immediate review.
        </div>
        <div v-for="app in pendingApplications" :key="app.id" class="px-6 py-5 hover:bg-gray-50/50 transition-colors">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-center">
              <div :class="['w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-black mr-4 shadow-sm overflow-hidden', !app.user?.avatarUrl ? (app.user?.avatarColor || 'bg-blue-600') : '']">
                <img v-if="app.user?.avatarUrl" :src="app.user.avatarUrl" class="w-full h-full object-cover" />
                <span v-else>{{ app.user?.avatar || '?' }}</span>
              </div>
              <div>
                <h3 class="font-bold text-gray-900">{{ app.user?.name }}</h3>
                <p class="text-xs text-gray-500 font-mono">{{ app.user?.email }}</p>
              </div>
            </div>
            
            <div class="flex items-center gap-2">
              <button 
                @click="handleApprove(app.id)"
                class="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-colors shadow-sm"
              >
                Approve
              </button>
              <button 
                @click="handleReject(app.id)"
                class="px-4 py-2 bg-white border border-rose-200 text-rose-600 text-xs font-bold rounded-lg hover:bg-rose-50 transition-colors"
              >
                Reject
              </button>
              <router-link 
                to="/admin/teachers"
                class="px-4 py-2 bg-white border border-gray-200 text-gray-700 text-xs font-bold rounded-lg hover:bg-gray-50 transition-colors"
              >
                View Details
              </router-link>
            </div>
          </div>
        </div>
      </div>
      
      <div v-if="pendingCount > 5" class="px-6 py-4 bg-gray-50 border-t border-gray-100 text-center">
        <router-link to="/admin/teachers" class="text-sm font-bold text-blue-600 hover:text-blue-700">
          View all {{ pendingCount }} applications →
        </router-link>
      </div>
    </div>
  </div>
</template>
