<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import {
  LayoutDashboard as LayoutDashboardIcon,
  BookOpen as BookOpenIcon,
  Users as UsersIcon,
  MessageSquare as MessageSquareIcon,
  Settings as SettingsIcon,
  Calendar as CalendarIcon,
  DollarSign as DollarSignIcon,
  Plus as PlusIcon,
  ClipboardList as ClipboardListIcon,
  BarChart3 as BarChart3Icon,
  Shield as ShieldIcon,
  Flag as FlagIcon,
  Tag as TagIcon,
  GraduationCap as GraduationCapIcon,
  Menu as MenuIcon,
  X as XIcon,
  ChevronLeft as ChevronLeftIcon,
  Award as AwardIcon,
  HelpCircle as HelpCircleIcon,
  Bell as BellIcon
} from 'lucide-vue-next';
import { useAuth, type UserRole } from '../composables/useAuth';

const { user } = useAuth();
const route = useRoute();
const sidebarOpen = ref(false);
const collapsed = ref(false);

interface SidebarItem {
  name: string;
  path: string;
  icon: any;
  badge?: string;
}

const getSidebarItems = (role: UserRole): SidebarItem[] => {
  switch (role) {
    case 'student':
      return [
        { name: 'Overview', path: '/dashboard', icon: LayoutDashboardIcon },
        { name: 'My Courses', path: '/dashboard/my-courses', icon: BookOpenIcon },
        { name: 'Live Classes', path: '/dashboard/live-classes', icon: CalendarIcon },
        { name: 'Certificates', path: '/dashboard/certificates', icon: AwardIcon },
        { name: 'Messages', path: '/dashboard/messages', icon: MessageSquareIcon, badge: '3' },
        { name: 'My Requests', path: '/dashboard/my-requests', icon: ClipboardListIcon },
        { name: 'Settings', path: '/dashboard/settings', icon: SettingsIcon },
        { name: 'Help', path: '/dashboard/help', icon: HelpCircleIcon }
      ];
    case 'teacher':
      return [
        { name: 'Overview', path: '/teacher', icon: LayoutDashboardIcon },
        { name: 'My Courses', path: '/teacher/courses', icon: BookOpenIcon },
        { name: 'Create Course', path: '/teacher/create-course', icon: PlusIcon },
        { name: 'Students', path: '/teacher/students', icon: UsersIcon },
        { name: 'Schedule', path: '/teacher/schedule', icon: CalendarIcon },
        { name: 'Earnings', path: '/teacher/earnings', icon: DollarSignIcon },
        { name: 'Messages', path: '/teacher/messages', icon: MessageSquareIcon, badge: '5' },
        { name: 'Reviews', path: '/teacher/reviews', icon: BarChart3Icon },
        { name: 'Settings', path: '/teacher/settings', icon: SettingsIcon }
      ];
    case 'admin':
      return [
        { name: 'Overview', path: '/admin', icon: LayoutDashboardIcon },
        { name: 'Users', path: '/admin/users', icon: UsersIcon },
        { name: 'Courses', path: '/admin/courses', icon: BookOpenIcon },
        { name: 'Teachers', path: '/admin/teachers', icon: GraduationCapIcon },
        { name: 'Transactions', path: '/admin/transactions', icon: DollarSignIcon },
        { name: 'Reports', path: '/admin/reports', icon: FlagIcon },
        { name: 'Analytics', path: '/admin/analytics', icon: BarChart3Icon },
        { name: 'Promotions', path: '/admin/promotions', icon: TagIcon },
        { name: 'Moderation', path: '/admin/moderation', icon: ShieldIcon },
        { name: 'Settings', path: '/admin/settings', icon: SettingsIcon }
      ];
  }
};

const getRoleLabel = (role: UserRole): string => {
  switch (role) {
    case 'student': return 'Student Dashboard';
    case 'teacher': return 'Teacher Dashboard';
    case 'admin': return 'Admin Panel';
  }
};

const getRoleColor = (role: UserRole): string => {
  switch (role) {
    case 'student': return 'bg-blue-600';
    case 'teacher': return 'bg-emerald-600';
    case 'admin': return 'bg-red-600';
  }
};

const sidebarItems = computed(() => user.value ? getSidebarItems(user.value.role) : []);
const roleLabel = computed(() => user.value ? getRoleLabel(user.value.role) : '');
const roleColor = computed(() => user.value ? getRoleColor(user.value.role) : '');

const isActive = (path: string) => {
  if (path === '/dashboard' || path === '/teacher' || path === '/admin') {
    return route.path === path;
  }
  return route.path.startsWith(path);
};
</script>

<template>
  <Header />
  <div v-if="user" class="flex h-screen bg-gray-50 overflow-hidden">
    <!-- Mobile Overlay -->
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 bg-black/50 z-40 lg:hidden"
      @click="sidebarOpen = false"
    ></div>

    <!-- Sidebar -->
    <aside
      :class="[
        'fixed lg:static inset-y-0 left-0 z-50 bg-white border-r border-gray-200 flex flex-col transform transition-all duration-300 ease-in-out',
        collapsed ? 'w-20' : 'w-64',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      ]"
    >
      <!-- Sidebar Header -->
      <div class="h-16 flex items-center justify-between px-4 border-b border-gray-200">
        <router-link v-if="!collapsed" to="/" class="flex items-center space-x-2">
          <img src="/logo.png" alt="Logo" class="h-8 w-auto transition-transform group-hover:scale-105" />
          
          <span class="font-bold text-lg text-gray-900">រៀនអត់?</span>
        </router-link>
        
        <div v-if="collapsed" :class="[roleColor, 'p-1.5 rounded-lg mx-auto']">
          <GraduationCapIcon class="w-5 h-5 text-white" />
        </div>

        <button
          @click="collapsed = !collapsed"
          class="hidden lg:flex p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronLeftIcon :class="['w-5 h-5 transition-transform', collapsed ? 'rotate-180' : '']" />
        </button>

        <button
          @click="sidebarOpen = false"
          class="lg:hidden p-1.5 text-gray-400 hover:text-gray-600"
        >
          <XIcon class="w-5 h-5" />
        </button>
      </div>

      <!-- Role Badge -->
      <div v-if="!collapsed" class="px-4 py-3 border-b border-gray-100">
        <span :class="['inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold text-white', roleColor]">
          {{ roleLabel }}
        </span>
      </div>

      <!-- Navigation -->
      <nav class="flex-grow overflow-y-auto py-4 px-3">
        <div class="space-y-1">
          <router-link
            v-for="item in sidebarItems"
            :key="item.path"
            :to="item.path"
            @click="sidebarOpen = false"
            :class="[
              'flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
              collapsed ? 'justify-center' : '',
              isActive(item.path) ? `${roleColor} text-white shadow-sm` : 'text-gray-700 hover:bg-gray-100'
            ]"
            :title="collapsed ? item.name : undefined"
          >
            <component :is="item.icon" :class="['w-5 h-5 flex-shrink-0', collapsed ? '' : 'mr-3']" />
            
            <template v-if="!collapsed">
              <span class="flex-grow">{{ item.name }}</span>
              <span
                v-if="item.badge"
                :class="['text-xs font-bold px-2 py-0.5 rounded-full', isActive(item.path) ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700']"
              >
                {{ item.badge }}
              </span>
            </template>
          </router-link>
        </div>
      </nav>

      <!-- User Info -->
      <div class="p-4 border-t border-gray-200">
        <div :class="['flex items-center', collapsed ? 'justify-center' : '']">
          <div :class="['w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0', user.avatarColor]">
            {{ user.avatar }}
          </div>
          <div v-if="!collapsed" class="ml-3 min-w-0">
            <p class="text-sm font-bold text-gray-900 truncate">{{ user.name }}</p>
            <p class="text-xs text-gray-500 truncate">{{ user.email }}</p>
          </div>
        </div>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex-grow flex flex-col overflow-hidden">
      <!-- Dashboard Top Bar -->
      <header class="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-8 flex-shrink-0">
        <div class="flex items-center">
          <button
            @click="sidebarOpen = true"
            class="lg:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg mr-3"
          >
            <MenuIcon class="w-6 h-6" />
          </button>
          <h1 class="text-lg font-bold text-gray-900">{{ roleLabel }}</h1>
        </div>

        <div class="flex items-center space-x-3">
          <button class="p-2 text-gray-600 hover:bg-gray-100 rounded-lg relative">
            <BellIcon class="w-5 h-5" />
            <span class="absolute top-1 right-1 w-2 h-2 bg-red-600 rounded-full"></span>
          </button>
          <router-link
            to="/"
            class="text-sm text-blue-600 hover:text-blue-700 font-medium hidden sm:block"
          >
            ← Back to Site
          </router-link>
        </div>
      </header>

      <!-- Page Content -->
      <main class="flex-grow overflow-y-auto p-4 lg:p-8">
        <router-view />
      </main>
    </div>
  </div>
</template>
