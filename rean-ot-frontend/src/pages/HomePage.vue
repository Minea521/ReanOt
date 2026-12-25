<script setup lang="ts">
import { onMounted, ref } from "vue";
import { ArrowRight, BookOpen, GraduationCap, PlayCircle, Users } from "lucide-vue-next";
import CourseCard from "../components/courses/CourseCard.vue";
import { courses as fallbackCourses } from "../data.ts";
import { fetchCourseGridWithMeta } from "../composables/fetchCourses.ts";
import type { CourseCardModel } from "../composables/fetchCourses.ts";
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";
import CategoryNav from "../components/CategoryNav.vue";
import { useLangStore } from "../stores/useLang";

const langStore = useLangStore();

const featured = ref<CourseCardModel[]>(
  fallbackCourses.slice(0, 4).map((c) => ({
    id: c.id,
    title: c.title,
    teacher: c.teacher,
    price: c.price,
    rating: c.rating,
    thumbnailGradient: c.thumbnailGradient,
    duration: c.duration,
    studentCount: c.studentCount,
    category: c.category,
    hasPreviewVideo: false,
    hasThumbnailImage: false,
    courseType: '',
  })),
);

const homeCatalogMeta = ref({ staleListApi: false, noPreviewObjects: false });

onMounted(async () => {
  try {
    const { items, staleListApi, noPreviewObjects } = await fetchCourseGridWithMeta(4);
    homeCatalogMeta.value = { staleListApi, noPreviewObjects };
    if (items.length) {
      featured.value = items;
    }
  } catch {
    /* keep fallback */
  }
});
</script>

<template>
<Header />
<CategoryNav />
  <div class="flex min-h-screen flex-col">
    <section class="relative overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white">
      <div
        class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"
      ></div>
      <div class="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-32">
        <div class="grid items-center gap-12 lg:grid-cols-2">
          <div class="max-w-2xl">
            <h1 class="mb-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl lg:text-6xl">
              {{ langStore.t.home.heroTitle1 }}
              <br />
              <span class="text-blue-300">{{ langStore.t.home.heroTitle2 }}</span>
            </h1>
            <p class="mb-8 max-w-2xl text-lg leading-relaxed text-blue-100 md:text-xl">
              {{ langStore.t.home.heroSubtitle }}
            </p>
            <div class="flex flex-col gap-4 sm:flex-row">
              <router-link
                to="/courses"
                class="inline-flex items-center justify-center rounded-lg border border-transparent bg-white px-6 py-3.5 text-base font-medium text-blue-900 shadow-lg transition-colors hover:bg-gray-50"
              >
                {{ langStore.t.home.findCourses }}
                <ArrowRight class="ml-2 h-5 w-5" />
              </router-link>
              <router-link
                to="/become-teacher"
                class="inline-flex items-center justify-center rounded-lg border-2 border-blue-300 px-6 py-3.5 text-base font-medium text-white transition-colors hover:bg-blue-800"
              >
                {{ langStore.t.home.becomeTeacher }}
              </router-link>
            </div>
          </div>

          <div class="relative hidden lg:block">
            <div class="absolute inset-0 rotate-3 transform rounded-2xl bg-gradient-to-tr from-blue-400 to-indigo-400 opacity-50 blur-lg"></div>
            <div class="relative -rotate-2 transform rounded-2xl bg-white p-6 shadow-2xl">
              <div class="mb-6 flex items-center space-x-4 border-b border-gray-100 pb-4">
                <div class="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                  <PlayCircle class="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 class="font-bold text-gray-900">Python Basics</h3>
                  <p class="text-sm text-gray-500">Trending class</p>
                </div>
              </div>
              <div class="space-y-3">
                <div class="h-4 w-3/4 rounded bg-gray-100"></div>
                <div class="h-4 w-full rounded bg-gray-100"></div>
                <div class="h-4 w-5/6 rounded bg-gray-100"></div>
              </div>
              <div class="mt-6 flex items-center justify-between">
                <div class="flex -space-x-2">
                  <div class="h-8 w-8 rounded-full border-2 border-white bg-red-200"></div>
                  <div class="h-8 w-8 rounded-full border-2 border-white bg-green-200"></div>
                  <div class="h-8 w-8 rounded-full border-2 border-white bg-yellow-200"></div>
                </div>
                <div class="text-sm font-medium text-blue-600"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="bg-gray-50 py-20">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="mx-auto mb-16 max-w-3xl text-center">
          <h2 class="mb-4 text-3xl font-bold text-gray-900">{{ langStore.t.home.howItWorksTitle }}</h2>
        </div>
        <div class="grid gap-10 md:grid-cols-3">
          <div
            class="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm transition-shadow hover:shadow-md"
          >
            <div class="mx-auto mb-6 flex h-16 w-16 -rotate-3 transform items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
              <BookOpen class="h-8 w-8" />
            </div>
            <h3 class="mb-3 text-xl font-bold text-gray-900">{{ langStore.t.home.step1Title }}</h3>
            <p class="text-gray-600">
              {{ langStore.t.home.step1Desc }}
            </p>
          </div>
          <div
            class="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm transition-shadow hover:shadow-md"
          >
            <div class="mx-auto mb-6 flex h-16 w-16 rotate-3 transform items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
              <Users class="h-8 w-8" />
            </div>
            <h3 class="mb-3 text-xl font-bold text-gray-900">{{ langStore.t.home.step2Title }}</h3>
            <p class="text-gray-600">
              {{ langStore.t.home.step2Desc }}
            </p>
          </div>
          <div
            class="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm transition-shadow hover:shadow-md"
          >
            <div class="mx-auto mb-6 flex h-16 w-16 -rotate-3 transform items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
              <GraduationCap class="h-8 w-8" />
            </div>
            <h3 class="mb-3 text-xl font-bold text-gray-900">{{ langStore.t.home.step3Title }}</h3>
            <p class="text-gray-600">
              {{ langStore.t.home.step3Desc }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="bg-white py-20">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="mb-10 flex items-end justify-between">
          <div>
            <h2 class="mb-2 text-3xl font-bold text-gray-900">{{ langStore.t.home.popularCourses }}</h2>
            <p class="text-gray-600">{{ langStore.t.home.popularCoursesSub }}</p>
          </div>
          <router-link to="/courses" class="mb-0.5 hidden items-center font-medium text-blue-600 hover:text-blue-700 sm:flex">
            {{ langStore.t.home.viewAllCourses }}
            <ArrowRight class="ml-1 h-4 w-4" />
          </router-link>
        </div>
        <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <CourseCard v-for="course in featured" :key="course.id" v-bind="course" />
        </div>
        <div class="mt-8 text-center sm:hidden">
          <router-link to="/courses" class="inline-flex items-center font-medium text-blue-600 hover:text-blue-700">
            {{ langStore.t.home.viewAllCourses }}
            <ArrowRight class="ml-1 h-4 w-4" />
          </router-link>
        </div>
      </div>
    </section>

    <section class="bg-blue-50 py-20">
      <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div class="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-xl">
          <div class="grid md:grid-cols-2">
            <div class="flex flex-col justify-center p-10 lg:p-12">
              <h2 class="mb-4 text-3xl font-bold text-gray-900">{{ langStore.t.home.shareKnowledge }}</h2>
              <p class="mb-8 text-lg text-gray-600">
                {{ langStore.t.home.shareKnowledgeDesc }}
              </p>
              <div>
                <router-link
                  to="/become-teacher"
                  class="inline-block rounded-lg bg-blue-600 px-8 py-3.5 font-medium text-white shadow-md transition-colors hover:bg-blue-700"
                >
                  {{ langStore.t.home.startTeachingToday }}
                </router-link>
              </div>
            </div>
            <div class="flex min-h-[300px] items-center justify-center bg-gradient-to-br from-blue-400 to-indigo-600 p-10">
              <div class="text-center text-white">
                <GraduationCap class="mx-auto mb-6 h-24 w-24 opacity-90" />
                <p class="text-xl font-medium text-blue-50">{{ langStore.t.home.joinTeachers }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
  <Footer />
</template>
