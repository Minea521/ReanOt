<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import {
  User as UserIcon, BookOpen as BookOpenIcon, MessageSquare as MessageSquareIcon,
  Settings as SettingsIcon, LogOut as LogOutIcon, LayoutDashboard as LayoutDashboardIcon,
  GraduationCap as GraduationCapIcon, DollarSign as DollarSignIcon,
  Shield as ShieldIcon, Award as AwardIcon, HelpCircle as HelpCircleIcon
} from 'lucide-vue-next';
import { useAuth } from '../composables/useAuth';
import { useLangStore } from '../stores/useLang';

const { user, logout } = useAuth();
const langStore = useLangStore();
const router = useRouter();
const isOpen = ref(false);
const menuRef = ref<HTMLDivElement | null>(null);

const getDashboardPath = () => {
  switch (user.value?.role) {
    case 'teacher': return '/teacher';
    case 'admin': return '/admin';
    default: return '/student';
  }
};

const badge = computed(() => {
  switch (user.value?.role) {
    case 'teacher': return { label: 'Teacher', color: 'bg-emerald-100 text-emerald-700' };
    case 'admin':   return { label: 'Admin',   color: 'bg-red-100 text-red-700' };
    default:        return { label: 'Student', color: 'bg-blue-100 text-blue-700' };
  }
});

const handleClickOutside = (e: MouseEvent) => {
  if (menuRef.value && !menuRef.value.contains(e.target as Node)) isOpen.value = false;
};

onMounted(() => document.addEventListener('mousedown', handleClickOutside));
onUnmounted(() => document.removeEventListener('mousedown', handleClickOutside));

const handleLogout = () => {
  logout();
  isOpen.value = false;
  router.push('/');
};
</script>

<template>
  <div v-if="user" class="relative" ref="menuRef">
    <button @click="isOpen = !isOpen" class="flex items-center space-x-2 p-1 rounded-full hover:bg-gray-100 transition-colors">
      <div v-if="user.avatarUrl" class="w-9 h-9 rounded-full overflow-hidden border border-gray-200">
        <img :src="user.avatarUrl" class="w-full h-full object-cover" />
      </div>
      <div v-else :class="['w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm', user.avatarColor]">
        {{ user.avatar }}
      </div>
    </button>

    <div v-if="isOpen" class="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-200 py-2 z-50">
      <!-- User Info -->
      <div class="px-4 py-3 border-b border-gray-100">
        <div class="flex items-center justify-between mb-1">
          <p class="font-bold text-gray-900">{{ user.name }}</p>
          <span :class="['text-xs font-medium px-2 py-0.5 rounded-full', badge.color]">{{ badge.label }}</span>
        </div>
        <p class="text-sm text-gray-600">{{ user.email }}</p>
      </div>

      <!-- Dashboard Link -->
      <div class="py-1 border-b border-gray-100">
        <router-link :to="getDashboardPath()" @click="isOpen = false" class="flex items-center px-4 py-2.5 text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors font-medium">
          <LayoutDashboardIcon class="w-4 h-4 mr-3" />
          <span class="text-sm">Go to Dashboard</span>
        </router-link>
      </div>

      <!-- Role-specific items -->
      <div class="py-1">
        <template v-if="user.role === 'student'">
          <router-link to="/student/overview" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
            <BookOpenIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">My Courses</span>
          </router-link>
          <!-- <router-link to="/student/certificates" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
            <AwardIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">Certificates</span>
          </router-link> -->
          <!-- <router-link to="/messages" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
            <MessageSquareIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">Messages</span>
            <span class="ml-auto bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">3</span>
          </router-link> -->
        </template>
        <template v-else-if="user.role === 'teacher'">
          <router-link to="/teacher/courses" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
            <BookOpenIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">My Courses</span>
          </router-link>
          <router-link to="/teacher/create-course" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
            <GraduationCapIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">Create Course</span>
          </router-link>
          <router-link to="/teacher/earnings" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
            <DollarSignIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">Earnings</span>
          </router-link>
          <!-- <router-link to="/teacher/messages" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
            <MessageSquareIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">Messages</span>
            <span class="ml-auto bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">5</span>
          </router-link> -->
        </template>
        <template v-else-if="user.role === 'admin'">
          <router-link to="/admin/users" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
            <UserIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">Manage Users</span>
          </router-link>
          <router-link to="/admin/teachers" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
            <BookOpenIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">Manage Teachers</span>
          </router-link>
          <!-- <router-link to="/admin/moderation" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
            <ShieldIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">Moderation</span>
          </router-link> -->
        </template>
      </div>

      <!-- Common Links -->
      <div class="py-1 border-t border-gray-100">
        <router-link :to="`${getDashboardPath()}/settings`" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
          <SettingsIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">{{ langStore.t.nav.settings }}</span>
        </router-link>
        <router-link to="/help" @click="isOpen = false" class="flex items-center px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
          <HelpCircleIcon class="w-4 h-4 mr-3 text-gray-500" /><span class="text-sm font-medium">{{ langStore.t.nav.help }}</span>
        </router-link>
      </div>

      <!-- Logout -->
      <div class="border-t border-gray-100 pt-1">
        <button @click="handleLogout" class="flex items-center w-full px-4 py-2 text-red-600 hover:bg-red-50 transition-colors">
          <LogOutIcon class="w-4 h-4 mr-3" /><span class="text-sm font-medium">{{ langStore.t.nav.logout }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
