<script setup lang="ts">
import { BookOpen, Briefcase, Calculator, Code, FlaskConical, Languages, Palette } from "lucide-vue-next";
const categories = [
  { name: "All Subjects", icon: BookOpen, path: "/courses" },
  { name: "Programming", icon: Code, path: "/courses?category=programming" },
  { name: "Mathematics", icon: Calculator, path: "/courses?category=mathematics" },
  { name: "Languages", icon: Languages, path: "/courses?category=languages" },
  { name: "Design", icon: Palette, path: "/courses?category=design" },
  { name: "Business", icon: Briefcase, path: "/courses?category=business" },
  { name: "Sciences", icon: FlaskConical, path: "/courses?category=sciences" },
];
</script>
<template>
  <div class="border-b border-gray-200 bg-white shadow-sm">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="scrollbar-hide flex items-center space-x-1 overflow-x-auto py-3">
        <router-link v-for="category in categories" :key="category.name" :to="category.path" class="flex items-center whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-600">
          <component :is="category.icon" class="mr-2 h-4 w-4" />{{ category.name }}
        </router-link>
      </div>
    </div>
  </div>
</template>
