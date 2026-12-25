<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { GraduationCap, LayoutDashboard, Menu, ShoppingCart, X } from "lucide-vue-next";
import { useAuth } from "../composables/useAuth";
import UserMenu from "./UserMenu.vue";
import LanguageSelector from "./LanguageSelector.vue";
import { useLangStore } from "../stores/useLang";

const route = useRoute();
const { user, isLoggedIn } = useAuth();
const isMobileMenuOpen = ref(false);
const langStore = useLangStore();

const navLinks = computed(() => [
  { name: langStore.t.nav.courses, path: "/courses" },
  { name: langStore.t.nav.teachers, path: "/teachers" },
  { name: langStore.t.nav.requests, path: "/requests" },
  { name: langStore.t.nav.becomeTeacher, path: "/become-teacher" },
  { name: langStore.t.nav.about, path: "/about" },
  { name: langStore.t.nav.help, path: "/help" },
]);

const isActive = (path: string) => route.path === path;

const getDashboardPath = () => {
  if (!user.value) return "/dashboard";
  switch (user.value.role) {
    case "student":
      return "/student/overview"
    case "teacher":
      return "/teacher";
    case "admin":
      return "/admin";
    default:
      return "/dashboard";
  }
};

const messagesPath = computed(() => (user.value?.role === "teacher" ? "/teacher/messages" : "/dashboard/messages"));
const settingsPath = computed(() => `${getDashboardPath()}/settings`);
</script>

<template>
  <header class="sticky top-0 z-50 w-full border-b border-gray-100 bg-white shadow-sm">
    <div class="mx-auto h-16 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex h-full items-center justify-between">
        <router-link to="/" class="group flex flex-shrink-0 items-center space-x-2">
          <img src="/logo.png" alt="Logo" class="h-8 w-auto transition-transform group-hover:scale-105" />
          <span class="text-2xl font-bold tracking-tight text-gray-900">រៀនអត់?</span>
        </router-link>

        <nav class="hidden items-center space-x-6 lg:flex">
          <router-link
            v-for="link in navLinks"
            :key="link.path"
            :to="link.path"
            :class="[
              'whitespace-nowrap text-sm font-medium transition-colors hover:text-blue-600',
              isActive(link.path) ? 'text-blue-600' : 'text-gray-600',
            ]"
          >
            {{ link.name }}
          </router-link>
        </nav>

        <div class="hidden items-center space-x-3 md:flex">
          <!-- Language Selector -->
          <LanguageSelector />

          <template v-if="isLoggedIn">
            <router-link
              :to="getDashboardPath()"
              class="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100"
            >
              <LayoutDashboard class="mr-1.5 h-4 w-4" />
              {{ langStore.t.nav.dashboard }}
            </router-link>
            <!-- <NotificationsPanel /> -->
            <UserMenu />
          </template>
          <template v-else>
            <router-link to="/login" class="px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:text-blue-600"> {{ langStore.t.nav.signIn }} </router-link>
            <router-link
              to="/signup"
              class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
            >
              {{ langStore.t.nav.signUp }}
            </router-link>
          </template>
        </div>

        <div class="flex items-center space-x-2 md:hidden">
          <LanguageSelector />
          
          <template v-if="isLoggedIn">
            <!-- <NotificationsPanel /> -->
            <UserMenu />
          </template>
          
          <button
            type="button"
            class="p-2 text-gray-600 hover:text-gray-900 focus:outline-none"
            aria-label="Toggle menu"
            @click="isMobileMenuOpen = !isMobileMenuOpen"
          >
            <X v-if="isMobileMenuOpen" class="h-6 w-6" />
            <Menu v-else class="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>

    <div v-if="isMobileMenuOpen" class="border-t border-gray-100 bg-white shadow-lg md:hidden">
      <div class="px-4 pb-4 pt-2">
        <router-link
          v-if="isLoggedIn"
          :to="getDashboardPath()"
          class="mb-2 flex items-center rounded-lg bg-blue-50 px-3 py-3 text-base font-bold text-blue-600"
          @click="isMobileMenuOpen = false"
        >
          <LayoutDashboard class="mr-3 h-5 w-5" />
          {{ langStore.t.nav.myDashboard }}
          <span v-if="user?.role === 'teacher'" class="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700"> {{ langStore.t.dashboard.teacherRole }} </span>
          <span v-else-if="user?.role === 'admin'" class="ml-auto rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700"> {{ langStore.t.dashboard.adminRole }} </span>
        </router-link>

        <div class="space-y-1">
          <router-link
            v-for="link in navLinks"
            :key="link.path"
            :to="link.path"
            :class="[
              'block rounded-lg px-3 py-2.5 text-base font-medium',
              isActive(link.path) ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50',
            ]"
            @click="isMobileMenuOpen = false"
          >
            {{ link.name }}
          </router-link>
        </div>

        <div v-if="isLoggedIn" class="mt-3 space-y-1 border-t border-gray-100 pt-3">
          <!-- <router-link
            :to="messagesPath"
            class="block rounded-lg px-3 py-2.5 text-base font-medium text-gray-700 hover:bg-gray-50"
            @click="isMobileMenuOpen = false"
          >
            {{ langStore.t.nav.messages }}
            <span class="ml-2 rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">3</span>
          </router-link> -->
          <router-link
            :to="settingsPath"
            class="block rounded-lg px-3 py-2.5 text-base font-medium text-gray-700 hover:bg-gray-50"
            @click="isMobileMenuOpen = false"
          >
            {{ langStore.t.nav.settings }}
          </router-link>
        </div>

        <div v-else class="mt-3 flex flex-col space-y-2 border-t border-gray-100 pt-3">
          <router-link
            to="/login"
            class="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-center text-base font-medium text-gray-700 hover:bg-gray-50"
            @click="isMobileMenuOpen = false"
          >
            {{ langStore.t.nav.signIn }}
          </router-link>
          <router-link
            to="/signup"
            class="w-full rounded-lg bg-blue-600 px-3 py-2.5 text-center text-base font-medium text-white hover:bg-blue-700"
            @click="isMobileMenuOpen = false"
          >
            {{ langStore.t.nav.signUp }}
          </router-link>
        </div>
      </div>
    </div>
  </header>
</template>