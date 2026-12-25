<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Search, SlidersHorizontal } from "lucide-vue-next";
import CourseCard from "../../components/courses/CourseCard.vue";
import { fetchCourseGridWithMeta } from "../../composables/fetchCourses";
import type { CourseCardModel } from "../../composables/fetchCourses";
import Header from "@/components/Header.vue";
import Footer from "@/components/Footer.vue";
import CategoryNav from "@/components/CategoryNav.vue";

const route = useRoute();
const router = useRouter();

const sortBy = ref("popular");
const showFilters = ref(false);
const searchQuery = ref("");
const selectedCategory = ref("");
const priceFilter = ref("all");
const ratingFilter = ref(0);
const courseTypeFilter = ref<string[]>(['recorded', 'live']);

const displayCourses = ref<CourseCardModel[]>([]);

function syncFromRoute() {
  searchQuery.value = String(route.query.q ?? "").trim();
  selectedCategory.value = String(route.query.category ?? "").trim().toLowerCase();
}

const catalogMeta = ref({ staleListApi: false, noPreviewObjects: false });

onMounted(async () => {
  syncFromRoute();
  try {
    const { items, staleListApi, noPreviewObjects } = await fetchCourseGridWithMeta(100);
    catalogMeta.value = { staleListApi, noPreviewObjects };
    if (items.length) {
      displayCourses.value = items;
    }
  } catch {
    console.error('Failed to fetch courses from backend');
  }
});

// Deep watch on route.query so navigation from CategoryNav always triggers an update
watch(
  () => route.query,
  () => {
    syncFromRoute();
  },
  { deep: true }
);

const sortedAndFilteredCourses = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const cat = selectedCategory.value;
  let list = displayCourses.value;

  // 1. Category Filter
  if (cat && cat !== "all") {
    list = list.filter((c) => {
      const courseCat = (c.category ?? "").toLowerCase();
      return courseCat.includes(cat) || cat.includes(courseCat);
    });
  }

  // 2. Search
  if (q) {
    list = list.filter((c) => {
      const hay = `${c.title} ${c.teacher} ${c.category}`.toLowerCase();
      return hay.includes(q);
    });
  }

  // 3. Price filter
  if (priceFilter.value === "free") {
    list = list.filter((c) => c.price === 0);
  } else if (priceFilter.value === "under20") {
    list = list.filter((c) => c.price > 0 && c.price < 20);
  } else if (priceFilter.value === "20to50") {
    list = list.filter((c) => c.price >= 20 && c.price <= 50);
  }

  // 4. Course type filter
  if (courseTypeFilter.value.length > 0 && courseTypeFilter.value.length < 2) {
    list = list.filter((c) => courseTypeFilter.value.includes(((c as any).courseType ?? 'recorded')));
  }

  // 5. Rating filter
  if (ratingFilter.value > 0) {
    list = list.filter((c) => c.rating >= ratingFilter.value);
  }

  // 6. Sort
  const out = [...list];
  switch (sortBy.value) {
    case "popular": out.sort((a, b) => b.studentCount - a.studentCount); break;
    case "rating": out.sort((a, b) => b.rating - a.rating); break;
    case "price-low": out.sort((a, b) => a.price - b.price); break;
    case "price-high": out.sort((a, b) => b.price - a.price); break;
    case "newest": out.sort((a, b) => a.title.localeCompare(b.title)); break;
  }
  return out;
});

function submitExploreSearch() {
  const q = searchQuery.value.trim();
  void router.push({
    path: "/courses",
    query: {
      ...route.query,
      q: q || undefined,
    },
  });
}
</script>

<template>
  <Header/>
  <CategoryNav/>
  <div class="min-h-screen bg-gray-50">
    <!-- Clean & Spaced Search Bar Container -->
    <div class="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <div class="relative w-full">
        <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
          <Search class="h-5 w-5 text-gray-400" />
        </div>
        <input
          v-model="searchQuery"
          type="search"
          enterkeyhint="search"
          class="block w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-11 pr-4 text-sm text-gray-900 shadow-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
          placeholder="Search courses, skills, or teachers..."
          aria-label="Search courses"
          @keydown.enter.prevent="submitExploreSearch"
        />
      </div>
    </div>

    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div
        v-if="catalogMeta.staleListApi"
        class="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
      >
        <p class="font-semibold">You will not see preview clips on cards until the API is updated.</p>
        <p class="mt-1">
          The running backend still serves an <strong>old</strong>
          <code class="rounded bg-amber-100 px-1">GET /api/courses</code> shape (it includes <code class="rounded bg-amber-100 px-1">teacherId</code> on each
          row and has no <code class="rounded bg-amber-100 px-1">hasPreviewVideo</code>). It also does not register
          <code class="rounded bg-amber-100 px-1">/api/courses/:id/preview-video/stream</code>.
        </p>
        <p class="mt-2">
          Stop that process and start Nest from the current repo:
          <code class="rounded bg-amber-100 px-1">cd rean-ot-backend &amp;&amp; npm run start:dev</code> (or rebuild/restart your API container). Then reload this page.
        </p>
      </div>

      <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-4">
          <p class="font-medium text-gray-600">
            {{ sortedAndFilteredCourses.length }} courses
            <span v-if="searchQuery.trim()" class="text-gray-500"> (of {{ displayCourses.length }}) </span>
          </p>
          <button
            type="button"
            class="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            @click="showFilters = !showFilters"
          >
            <SlidersHorizontal class="h-4 w-4" />
            Filters
          </button>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-600">Sort by:</span>
          <select
            v-model="sortBy"
            class="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="popular">Most Popular</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Title (A-Z)</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div v-if="showFilters" class="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div class="grid grid-cols-1 gap-6 md:grid-cols-3">

          <!-- Price -->
          <div>
            <h3 class="mb-3 text-sm font-semibold text-gray-900">Price</h3>
            <div class="space-y-2">
              <label class="flex cursor-pointer items-center">
                <input type="radio" v-model="priceFilter" value="all"
                  class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span class="ml-2 text-sm text-gray-700">All Prices</span>
              </label>
              <label class="flex cursor-pointer items-center">
                <input type="radio" v-model="priceFilter" value="free"
                  class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span class="ml-2 text-sm text-gray-700">Free</span>
              </label>
              <label class="flex cursor-pointer items-center">
                <input type="radio" v-model="priceFilter" value="under20"
                  class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span class="ml-2 text-sm text-gray-700">Under $20</span>
              </label>
              <label class="flex cursor-pointer items-center">
                <input type="radio" v-model="priceFilter" value="20to50"
                  class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span class="ml-2 text-sm text-gray-700">$20 - $50</span>
              </label>
            </div>
          </div>

          <!-- Course Type -->
          <div>
            <h3 class="mb-3 text-sm font-semibold text-gray-900">Course Type</h3>
            <div class="space-y-2">
              <label class="flex cursor-pointer items-center">
                <input type="checkbox" v-model="courseTypeFilter" value="recorded"
                  class="h-4 w-4 rounded border-gray-300 text-blue-600" />
                <span class="ml-2 text-sm text-gray-700">Recorded Video</span>
              </label>
              <label class="flex cursor-pointer items-center">
                <input type="checkbox" v-model="courseTypeFilter" value="live"
                  class="h-4 w-4 rounded border-gray-300 text-blue-600" />
                <span class="ml-2 text-sm text-gray-700">Live Class</span>
              </label>
            </div>
          </div>

          <!-- Rating -->
          <div>
            <h3 class="mb-3 text-sm font-semibold text-gray-900">Rating</h3>
            <div class="space-y-2">
              <label class="flex cursor-pointer items-center">
                <input type="radio" v-model="ratingFilter" :value="0"
                  class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span class="ml-2 text-sm text-gray-700">All Ratings</span>
              </label>
              <label class="flex cursor-pointer items-center">
                <input type="radio" v-model="ratingFilter" :value="4.5"
                  class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span class="ml-2 text-sm text-gray-700">4.5 & up</span>
              </label>
              <label class="flex cursor-pointer items-center">
                <input type="radio" v-model="ratingFilter" :value="4.0"
                  class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span class="ml-2 text-sm text-gray-700">4.0 & up</span>
              </label>
              <label class="flex cursor-pointer items-center">
                <input type="radio" v-model="ratingFilter" :value="3.5"
                  class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span class="ml-2 text-sm text-gray-700">3.5 & up</span>
              </label>
            </div>
          </div>

        </div>
      </div>

      <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <CourseCard v-for="course in sortedAndFilteredCourses" :key="course.id" v-bind="course" />
      </div>

      <div class="mt-12 flex justify-center">
        <nav class="flex items-center gap-2" aria-label="Pagination">
          <button type="button" class="rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50">Previous</button>
          <button type="button" class="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white">1</button>
          <button type="button" class="rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50">2</button>
          <button type="button" class="rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50">3</button>
          <button type="button" class="rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50">Next</button>
        </nav>
      </div>
    </div>
  </div>
  <Footer/>
</template>