<script setup lang="ts">
import { computed, ref } from "vue";
import type { Component } from "vue";
import { useRoute } from "vue-router";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarClock,
  ChevronLeft,
  ClipboardList,
  DollarSign,
  Flag,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Plus,
  Settings,
  Shield,
  Tag,
  Users,
  X,
} from "lucide-vue-next";
import Footer from "../components/Footer.vue";

type NavItem = { name: string; path: string; icon: Component; badge?: string };

const studentItems: NavItem[] = [
  { name: "Overview", path: "/student/overview", icon: LayoutDashboard },
  { name: "My Courses", path: "/student/courses", icon: BookOpen },
  // { name: "Live Classes", path: "/student/live-classes", icon: Calendar },
  // { name: "Certificates", path: "/student/certificates", icon: Award },
  // {
  //   name: "Messages",
  //   path: "/student/messages",
  //   icon: MessageSquare,
  //   badge: "3",
  // },
  { name: "My Requests", path: "/student/my-requests", icon: ClipboardList },
  { name: "Settings", path: "/student/settings", icon: Settings },
  { name: "Help", path: "/student/help", icon: HelpCircle },
];

const teacherItems: NavItem[] = [
  { name: "Overview", path: "/teacher", icon: LayoutDashboard },
  { name: "My Courses", path: "/teacher/courses", icon: BookOpen },
  { name: "Create Course", path: "/teacher/create-course", icon: Plus },
  { name: "Students", path: "/teacher/students", icon: Users },
  // {
  //   name: "Schedule Class",
  //   path: "/teacher/schedule-class",
  //   icon: CalendarClock,
  // },
  // { name: "Schedule", path: "/teacher/schedule", icon: Calendar },
  { name: "Earnings", path: "/teacher/earnings", icon: DollarSign },
  // {
  //   name: "Messages",
  //   path: "/teacher/messages",
  //   icon: MessageSquare,
  //   badge: "5",
  // },
  { name: "Reviews", path: "/teacher/reviews", icon: BarChart3 },
  { name: "My Requests", path: "/teacher/my-requests", icon: ClipboardList },
  { name: "Settings", path: "/teacher/settings", icon: Settings },
];

const adminItems: NavItem[] = [
  { name: "Overview", path: "/admin", icon: LayoutDashboard },
  { name: "Users", path: "/admin/users", icon: Users },
  { name: "Courses", path: "/admin/courses", icon: BookOpen },
  { name: "Teachers", path: "/admin/teachers", icon: GraduationCap },
  { name: "Transactions", path: "/admin/transactions", icon: DollarSign },
  { name: "My Requests", path: "/admin/my-requests", icon: ClipboardList },
  // { name: "Reports", path: "/admin/reports", icon: Flag },
  // { name: "Analytics", path: "/admin/analytics", icon: BarChart3 },
  // { name: "Promotions", path: "/admin/promotions", icon: Tag },
  // { name: "Moderation", path: "/admin/moderation", icon: Shield },
  { name: "Settings", path: "/admin/settings", icon: Settings },
];

const route = useRoute();
const sidebarOpen = ref(false);
const collapsed = ref(false);

const roleLabel = computed(() => {
  if (route.path.startsWith("/teacher")) return "Teacher Dashboard";
  if (route.path.startsWith("/admin")) return "Admin Panel";
  return "Student Dashboard";
});
const roleColor = computed(() => {
  if (route.path.startsWith("/teacher")) return "bg-emerald-600";
  if (route.path.startsWith("/admin")) return "bg-red-600";
  return "bg-blue-600";
});
const navItems = computed(() => {
  if (route.path.startsWith("/teacher")) return teacherItems;
  if (route.path.startsWith("/admin")) return adminItems;
  return studentItems;
});
const isActive = (path: string) =>
  path === "/dashboard" || path === "/teacher" || path === "/admin"
    ? route.path === path
    : route.path.startsWith(path);
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gray-50">
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 z-40 bg-black/50 lg:hidden"
      @click="sidebarOpen = false"
    ></div>

    <div class="flex min-h-0 w-full flex-1 overflow-hidden">
      <aside
        :class="[
          'fixed inset-y-0 left-0 z-50 flex max-h-full flex-col border-r border-gray-200 bg-white transition-all duration-300 lg:static lg:max-h-none',
          collapsed ? 'w-20' : 'w-64',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        ]"
      >
        <div
          class="flex h-16 flex-shrink-0 items-center justify-between border-b border-gray-200 px-4"
        >
          <router-link v-if="!collapsed" to="/" class="flex items-center space-x-2">
            <img src="/logo.png" alt="Logo" class="h-8 w-auto transition-transform group-hover:scale-105" />
            <span class="text-lg font-bold text-gray-900">រៀនអត់?</span>
          </router-link>
          <div v-else :class="`${roleColor} mx-auto rounded-lg p-1.5`">
            <img src="/logo.png" alt="Logo" class="h-8 w-auto transition-transform group-hover:scale-105" />
          </div>
          <button
            class="hidden rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 lg:flex"
            @click="collapsed = !collapsed"
          >
            <ChevronLeft
              :class="[
                'h-5 w-5 transition-transform',
                collapsed ? 'rotate-180' : '',
              ]"
            />
          </button>
          <button
            class="p-1.5 text-gray-400 hover:text-gray-600 lg:hidden"
            @click="sidebarOpen = false"
          >
            <X class="h-5 w-5" />
          </button>
        </div>

        <div v-if="!collapsed" class="border-b border-gray-100 px-4 py-3">
          <span
            :class="`${roleColor} inline-flex rounded-full px-2.5 py-1 text-xs font-bold text-white`"
            >{{ roleLabel }}</span
          >
        </div>

        <nav class="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <div class="space-y-1">
            <router-link
              v-for="item in navItems"
              :key="item.path"
              :to="item.path"
              :title="collapsed ? item.name : undefined"
              :class="[
                'flex rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                collapsed ? 'justify-center' : 'items-center',
                isActive(item.path)
                  ? `${roleColor} text-white shadow-sm`
                  : 'text-gray-700 hover:bg-gray-100',
              ]"
              @click="sidebarOpen = false"
            >
              <component
                :is="item.icon"
                :class="['h-5 w-5 flex-shrink-0', collapsed ? '' : 'mr-3']"
              />
              <template v-if="!collapsed">
                <span class="min-w-0 flex-1">{{ item.name }}</span>
                <span
                  v-if="item.badge"
                  :class="[
                    'rounded-full px-2 py-0.5 text-xs font-bold',
                    isActive(item.path)
                      ? 'bg-white/20 text-white'
                      : 'bg-blue-100 text-blue-700',
                  ]"
                >
                  {{ item.badge }}
                </span>
              </template>
            </router-link>
          </div>
        </nav>
      </aside>

      <div class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header
          class="flex h-16 flex-shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 lg:px-8"
        >
          <div class="flex items-center">
            <button
              class="mr-3 rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
              @click="sidebarOpen = true"
            >
              <Menu class="h-6 w-6" />
            </button>
            <h1 class="text-lg font-bold text-gray-900">{{ roleLabel }}</h1>
          </div>
          <div class="flex items-center space-x-3">
            <button
              type="button"
              class="relative rounded-lg p-2 text-gray-600 hover:bg-gray-100"
            >
              <Bell class="h-5 w-5" /><span
                class="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-600"
              ></span>
            </button>
            <router-link
              to="/"
              class="hidden text-sm font-medium text-blue-600 hover:text-blue-700 sm:block"
              >← Back to Site</router-link
            >
          </div>
        </header>
        <main class="min-h-0 flex-1 overflow-y-auto p-4 lg:p-8">
          <router-view />
        </main>
      </div>
    </div>

    <Footer class="w-full flex-shrink-0" />
  </div>
</template>
