<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Search as SearchIcon, ArrowRight as ArrowRightIcon } from "lucide-vue-next";
import CourseCard from "../components/courses/CourseCard.vue";
// import { fetchCourseGridWithMeta } from "../lib/fetchCourses";
// import type { CourseCardModel } from "../lib/fetchCourses";
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";
import CategoryNav from "../components/CategoryNav.vue";

const route = useRoute();
const router = useRouter();

const query = computed(() => String(route.query.q ?? "").trim());
const searchInput = ref("");

watch(
    query,
    (q) => {
        searchInput.value = q;
    },
    { immediate: true },
);

const allCourses = ref<CourseCardModel[]>([]);
const loadFailed = ref(false);
const searchCatalogMeta = ref({ staleListApi: false, noPreviewObjects: false });

async function load() {
    loadFailed.value = false;
    try {
        const { items, staleListApi, noPreviewObjects } = await fetchCourseGridWithMeta(100);
        searchCatalogMeta.value = { staleListApi, noPreviewObjects };
        allCourses.value = items;
    } catch {
        loadFailed.value = true;
        allCourses.value = [];
    }
}

onMounted(load);

const results = computed(() => {
    const q = query.value.toLowerCase();
    if (!q) {
        return allCourses.value;
    }
    return allCourses.value.filter((c) => {
        const hay = `${c.title} ${c.teacher} ${c.category}`.toLowerCase();
        return hay.includes(q);
    });
});

function applySearch() {
    const q = searchInput.value.trim();
    void router.push({ path: "/search", query: q ? { q } : {} });
}
</script>

<template>
    <Header />
    <CategoryNav />
    <div class="min-h-screen bg-gray-50 py-8">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div class="mb-8">
                <h1 class="mb-4 text-3xl font-bold text-gray-900">Search Results for "{{ query || "all courses" }}"</h1>
                <p class="text-gray-600">{{ results.length }} courses found</p>
                <div v-if="searchCatalogMeta.staleListApi"
                    class="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                    Card videos need the current Nest API — restart <code
                        class="rounded bg-amber-100 px-1">rean-ot-backend</code>.
                </div>
                <div v-else-if="searchCatalogMeta.noPreviewObjects"
                    class="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
                    No preview MP4s in the database yet — use <code
                        class="rounded bg-sky-100 px-1">preview:attach-one</code> with MinIO running.
                </div>
                <p v-if="loadFailed" class="mt-2 text-sm text-amber-800">
                    Could not load the catalog — check that the API is running and try Explore.
                </p>
            </div>
            <div class="mb-8">
                <div class="relative max-w-2xl">
                    <SearchIcon class="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                    <input v-model="searchInput" type="search" enterkeyhint="search"
                        class="block w-full rounded-lg border border-gray-300 py-3 pl-12 pr-4 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Search for courses, skills, or teachers..." aria-label="Search courses"
                        @keydown.enter.prevent="applySearch" />
                </div>
            </div>

            <div v-if="results.length === 0 && !loadFailed"
                class="rounded-xl border border-gray-200 bg-white p-12 text-center">
                <SearchIcon class="mx-auto mb-4 h-16 w-16 text-gray-300" />
                <h3 class="mb-2 text-xl font-bold text-gray-900">No results found</h3>
                <p class="mb-6 text-gray-600">
                    We couldn't find any courses matching "{{ query }}". Try different keywords or browse our
                    categories.
                </p>
                <div class="flex flex-col justify-center gap-3 sm:flex-row">
                    <router-link to="/courses"
                        class="inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-3 font-bold text-white transition-colors hover:bg-blue-700">
                        Browse All Courses
                        <ArrowRightIcon class="ml-2 h-4 w-4" />
                    </router-link>
                    <router-link to="/teachers"
                        class="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-6 py-3 font-bold text-gray-700 transition-colors hover:bg-gray-50">
                        Find Teachers
                    </router-link>
                </div>
            </div>

            <div v-else class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                <CourseCard v-for="course in results" :key="course.id" v-bind="course" />
            </div>
        </div>
    </div>
    <Footer />
</template>
