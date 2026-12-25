<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  SlidersHorizontal,
  MessageSquare,
  ChevronDown,
  X,
  Users,
  Sparkles,
  BookOpen,
  Search
} from "lucide-vue-next";
import TeacherCard from "../../components/TeacherCard.vue";
import TeacherFilterPanel from "../../components/TeacherFilterPanel.vue";
import Header from "../../components/Header.vue";
import Footer from "../../components/Footer.vue";
import type { FilterState, RatingFilter, SubjectFilter } from "../../composables/teacherFilters.ts";
import { RATING_LABELS, SUBJECT_LABELS } from "../../composables/teacherFilters.ts";
import { fetchTeachers, type TeacherCardRow } from "../../composables/fetchTeachers.ts";

type ApiTeacherRow = TeacherCardRow;
type SortOption = "rating" | "students" | "courses";

const SUBJECT_KEYWORDS: Record<Exclude<SubjectFilter, "all">, string[]> = {
  programming: ["programming", "python", "java", "web", "vue", "react", "javascript", "code", "dev"],
  mathematics: ["math", "calculus", "physics", "algebra", "statistics"],
  languages: ["english", "ielts", "japanese", "language", "khmer", "french"],
  design: ["design", "ui", "ux", "graphic", "illustrator", "photography", "figma"],
  business: ["business", "accounting", "finance", "marketing", "management"],
  sciences: ["science", "chemistry", "biology", "physics", "lab"],
};

const defaultFilters = (): FilterState => ({
  subject: "all",
  rating: "any",
});

const teacherList = ref<ApiTeacherRow[]>([]);
const loading = ref(true);
const loadError = ref("");

const searchQuery = ref("");
const sortBy = ref<SortOption>("rating");
const isMobileFilterOpen = ref(false);

const draftFilters = ref<FilterState>(defaultFilters());
const appliedFilters = ref<FilterState>(defaultFilters());

const activeFilterCount = computed(() => {
  let n = 0;
  if (appliedFilters.value.subject !== "all") n++;
  if (appliedFilters.value.rating !== "any") n++;
  return n;
});

const draftFilterCount = computed(() => {
  let n = 0;
  if (draftFilters.value.subject !== "all") n++;
  if (draftFilters.value.rating !== "any") n++;
  return n;
});

const heroStats = computed(() => {
  const list = teacherList.value;
  // Only teachers with reviewed courses count towards the average.
  const rated = list.filter((t) => t.rating > 0);
  const avgRating = rated.length > 0 ? rated.reduce((s, t) => s + t.rating, 0) / rated.length : 0;
  const subjects = new Set(list.flatMap((t) => t.subjects)).size;
  return {
    count: list.length,
    avgRating: avgRating.toFixed(1),
    subjects,
  };
});

type ActivePill = { id: string; label: string; clear: () => void };

const activeFilterPills = computed((): ActivePill[] => {
  const f = appliedFilters.value;
  const pills: ActivePill[] = [];
  if (f.subject !== "all") {
    pills.push({
      id: "subject",
      label: SUBJECT_LABELS[f.subject],
      clear: () => {
        draftFilters.value.subject = "all";
        appliedFilters.value.subject = "all";
      },
    });
  }
  if (f.rating !== "any") {
    pills.push({
      id: "rating",
      label: RATING_LABELS[f.rating],
      clear: () => {
        draftFilters.value.rating = "any";
        appliedFilters.value.rating = "any";
      },
    });
  }
  return pills;
});

const quickSubjects: SubjectFilter[] = [
  "programming",
  "mathematics",
  "languages",
  "design",
  "business",
];

function maybeApplyDesktop() {
  if (!isMobileFilterOpen.value) {
    applyFilters();
  }
}

function selectSubject(key: SubjectFilter) {
  draftFilters.value.subject = key;
  maybeApplyDesktop();
}

function selectRating(key: RatingFilter) {
  draftFilters.value.rating = key;
  maybeApplyDesktop();
}

function clearDraftFilters() {
  draftFilters.value = defaultFilters();
  if (!isMobileFilterOpen.value) {
    appliedFilters.value = defaultFilters();
  }
}

function matchesSubject(teacher: ApiTeacherRow, subject: SubjectFilter): boolean {
  if (subject === "all") return true;
  const normalizedKey = subject.toLowerCase() as Exclude<SubjectFilter, "all">;
  const keywords = SUBJECT_KEYWORDS[normalizedKey];
  if (!keywords) return false;
  
  const hay = `${teacher.subjects?.join(" ") || ""} ${teacher.bio || ""}`.toLowerCase();
  return keywords.some((kw) => hay.includes(kw));
}

function matchesRating(rating: number, filter: RatingFilter): boolean {
  if (filter === "any") return true;
  return rating >= Number(filter);
}

function matchesSearch(teacher: ApiTeacherRow, q: string): boolean {
  if (!q.trim()) return true;
  const hay = `${teacher.name || ""} ${teacher.subjects?.join(" ") || ""} ${teacher.bio || ""}`.toLowerCase();
  return hay.includes(q.trim().toLowerCase());
}

const filteredTeachers = computed(() => {
  const f = appliedFilters.value;
  let rows = teacherList.value.filter(
    (t) =>
      matchesSearch(t, searchQuery.value) &&
      matchesSubject(t, f.subject) &&
      matchesRating(t.rating, f.rating),
  );

  rows = [...rows];
  switch (sortBy.value) {
    case "students":
      rows.sort((a, b) => (b.studentCount || 0) - (a.studentCount || 0));
      break;
    case "courses":
      rows.sort((a, b) => (b.courseCount || 0) - (a.courseCount || 0));
      break;
    case "rating":
    default:
      rows.sort((a, b) => b.rating - a.rating);
      break;
  }
  return rows;
});

function clearAllFilters() {
  clearDraftFilters();
  appliedFilters.value = defaultFilters();
}

function applyFilters() {
  appliedFilters.value = {
    subject: draftFilters.value.subject,
    rating: draftFilters.value.rating,
  };
  isMobileFilterOpen.value = false;
}

function openMobileFilters() {
  draftFilters.value = {
    subject: appliedFilters.value.subject,
    rating: appliedFilters.value.rating,
  };
  isMobileFilterOpen.value = true;
}

function closeMobileFilters() {
  isMobileFilterOpen.value = false;
}

onMounted(async () => {
  loading.value = true;
  loadError.value = "";
  try {
    teacherList.value = await fetchTeachers();
  } catch {
    teacherList.value = [];
    loadError.value = "Could not load teachers from the API. Check that the backend container is running.";
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <Header />
  <div class="min-h-screen bg-gray-50">
    <div class="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 py-14 text-white">
      <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_50%)]" />
      <div class="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <h1 class="mb-3 text-4xl font-bold tracking-tight">Find Your Teacher</h1>
        <p class="mb-6 text-lg text-blue-100/90">Learn from expert teachers through their courses</p>
        
        <div class="mx-auto mb-8 max-w-xl relative">
          <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
            <Search class="h-5 w-5 text-gray-400" />
          </div>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search by name, subject, or skill keywords..."
            class="block w-full rounded-2xl border-0 bg-white py-4 pl-12 pr-4 text-gray-900 shadow-md placeholder-gray-400 focus:ring-2 focus:ring-blue-400 outline-none"
          />
        </div>

        <div class="mx-auto flex max-w-2xl flex-wrap justify-center gap-3">
          <div class="flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2 text-sm backdrop-blur-sm">
            <img src="" class="hidden" /><Users class="h-4 w-4 text-blue-100" />
            <span><strong class="font-semibold text-white">{{ heroStats.count }}</strong> teachers</span>
          </div>
          <div class="flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2 text-sm backdrop-blur-sm">
            <Sparkles class="h-4 w-4 text-blue-100" />
            <span><strong class="font-semibold text-white">{{ heroStats.avgRating }}</strong> avg rating</span>
          </div>
          <div class="flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2 text-sm backdrop-blur-sm">
            <BookOpen class="h-4 w-4 text-blue-100" />
            <span><strong class="font-semibold text-white">{{ heroStats.subjects }}</strong> subjects</span>
          </div>
        </div>
      </div>
    </div>

    <div class="border-b border-gray-200/80 bg-gradient-to-b from-white to-gray-50/80">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="scrollbar-hide flex items-center gap-2 overflow-x-auto py-3">
          <span class="mr-1 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Popular</span>
          <button
            v-for="slug in quickSubjects"
            :key="slug"
            type="button"
            class="shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all duration-200"
            :class="appliedFilters.subject === slug ? 'border-blue-600 bg-blue-600 text-white shadow-sm ring-2 ring-blue-100' : 'border-gray-200 bg-white text-gray-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700'"
            @click="selectSubject(slug)"
          >
            {{ SUBJECT_LABELS[slug] }}
          </button>
        </div>
      </div>
    </div>

    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div v-if="loadError" class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
        {{ loadError }}
      </div>
      <div class="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div class="flex flex-1 items-center justify-between rounded-xl border border-blue-100 bg-blue-50 p-4 sm:max-w-xl">
          <div class="flex items-center">
            <MessageSquare class="mr-3 h-5 w-5 flex-shrink-0 text-blue-600" />
            <p class="text-sm font-medium text-blue-900">Can't find what you need?</p>
          </div>
          <router-link to="/requests" class="ml-4 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700">
            Post Request
          </router-link>
        </div>
        <button
          type="button"
          class="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 lg:hidden"
          @click="openMobileFilters"
        >
          <SlidersHorizontal class="h-5 w-5" />
          Filters
          <span v-if="activeFilterCount" class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-semibold text-white">
            {{ activeFilterCount }}
          </span>
        </button>
      </div>

      <div class="flex flex-col gap-8 lg:flex-row lg:items-start">
        <aside class="hidden w-full shrink-0 lg:block lg:w-72 xl:w-[19rem]">
          <div class="sticky top-24 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div class="border-b border-blue-50 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 px-5 py-3">
              <p class="text-xs font-semibold uppercase tracking-wide text-blue-600">Refine results</p>
            </div>
            <div class="p-4">
              <TeacherFilterPanel
                :draft="draftFilters"
                desktop-instant
                @select-subject="selectSubject"
                @select-rating="selectRating"
                @clear="clearAllFilters"
                @apply="applyFilters"
              />
            </div>
          </div>
        </aside>

        <div class="min-w-0 flex-grow">
          <div v-if="activeFilterPills.length" class="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
            <span class="text-xs font-semibold uppercase tracking-wide text-gray-400">Active</span>
            <button
              v-for="pill in activeFilterPills"
              :key="pill.id"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800 hover:bg-blue-100"
              @click="pill.clear()"
            >
              {{ pill.label }}
              <X class="h-3.5 w-3.5 opacity-70" />
            </button>
            <button type="button" class="ml-auto text-sm font-medium text-gray-500 hover:text-gray-800" @click="clearAllFilters">
              Clear all
            </button>
          </div>

          <div class="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
            <p class="text-sm font-medium text-gray-600">
              {{ filteredTeachers.length }} teachers found
              <span v-if="activeFilterCount" class="font-normal text-gray-400">
                · {{ activeFilterCount }} filter{{ activeFilterCount === 1 ? "" : "s" }} active
              </span>
            </p>
            <div class="flex items-center gap-2">
              <span class="text-sm text-gray-600">Sort by:</span>
              <div class="relative">
                <select v-model="sortBy" class="cursor-pointer appearance-none rounded-lg border border-gray-300 bg-white py-2 pl-3 pr-9 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="rating">Highest Rated</option>
                  <option value="students">Most Students</option>
                  <option value="courses">Most Courses</option>
                </select>
                <ChevronDown class="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              </div>
            </div>
          </div>

          <div v-if="loading" class="rounded-xl border border-gray-200 bg-white px-6 py-16 text-center text-gray-500 shadow-sm animate-pulse">
            Loading teachers…
          </div>
          <div v-else-if="!filteredTeachers.length" class="rounded-xl border border-gray-200 bg-white px-6 py-16 text-center shadow-sm">
            <p class="text-lg font-bold text-gray-900">No teachers match your filters</p>
            <p class="mt-2 text-sm text-gray-600">Try clearing filters or broadening your search terms.</p>
            <button type="button" class="mt-6 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50" @click="clearAllFilters">
              Clear All Filters
            </button>
          </div>
          <div v-else class="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            <TeacherCard 
              v-for="t in filteredTeachers" 
              :key="t.id"
              :id="t.id"
              :name="t.name || 'Instructor'"
              :bio="t.bio || 'No biography provided.'"
              :rating="t.rating || 0"
              :course-count="t.courseCount || 0"
              :student-count="t.studentCount || 0"
              :subjects="t.subjects || []"

              :avatar-initials="(t.name || 'Instructor').split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()"
              :avatar-color="t.avatarColor || 'bg-blue-600'"
              
              :avatar-url="t.avatarUrl"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Mobile Filter Portal -->
    <Teleport to="body">
      <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" enter-to-class="opacity-100" leave-active-class="transition duration-150 ease-in" leave-from-class="opacity-100" leave-to-class="opacity-0">
        <div v-if="isMobileFilterOpen" class="fixed inset-0 z-50 bg-gray-900/40 lg:hidden" @click="closeMobileFilters" />
      </Transition>

      <Transition enter-active-class="transition duration-300 ease-out" enter-from-class="translate-y-full" enter-to-class="translate-y-0" leave-active-class="transition duration-200 ease-in" leave-from-class="translate-y-0" leave-to-class="translate-y-full">
        <div v-if="isMobileFilterOpen" class="fixed inset-x-0 bottom-0 z-[60] flex max-h-[92vh] flex-col rounded-t-2xl border border-gray-200 bg-white shadow-xl lg:hidden">
          <div class="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <div>
              <h2 class="text-lg font-bold text-gray-900">Filters</h2>
              <p v-if="draftFilterCount" class="text-xs text-gray-500">{{ draftFilterCount }} selected</p>
            </div>
            <button type="button" class="rounded-lg p-2 text-gray-500 hover:bg-gray-100" @click="closeMobileFilters">
              <X class="h-5 w-5" />
            </button>
          </div>

          <div class="overflow-y-auto px-5 py-5">
            <TeacherFilterPanel :draft="draftFilters" compact hide-actions @select-subject="selectSubject" @select-rating="selectRating" />
          </div>

          <div class="flex gap-3 border-t border-gray-100 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button type="button" class="flex-1 rounded-2xl border border-gray-300 bg-white py-3 text-sm font-semibold text-gray-700" @click="clearDraftFilters">Clear All</button>
            <button type="button" class="flex-[1.2] rounded-2xl bg-blue-600 py-3 text-sm font-semibold text-white" @click="applyFilters">Apply Filters</button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
  <Footer />
</template>