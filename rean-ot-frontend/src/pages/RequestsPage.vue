<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { apiFetch } from "@/composables/api";
import { useAuth } from "@/composables/useAuth";
import { REQUEST_SUBJECTS, errorMessage, type LearningRequest } from "@/composables/requests";
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";
import { CheckCircle, Filter, MessageSquare, Plus, Search, Trash2, X } from "lucide-vue-next";

const PAGE_SIZE = 10;

const { user, isLoggedIn } = useAuth();
const route = useRoute();
const router = useRouter();

const requests = ref<LearningRequest[]>([]);
const loading = ref(true);
const loadError = ref("");

const isMobileFilterOpen = ref(false);
const searchQuery = ref("");
const subjectFilter = ref<string>("all");
const visibleCount = ref(PAGE_SIZE);

// Post a request
const showPostModal = ref(false);
const isSubmitted = ref(false);
const postError = ref("");
const posting = ref(false);
const formData = reactive({ subject: "", title: "", description: "" });

// Respond (teachers)
type MyCourse = { id: string; title: string; status: string };
const respondTarget = ref<LearningRequest | null>(null);
const respondForm = reactive({ message: "", courseId: "" });
const respondError = ref("");
const responding = ref(false);
const respondDone = ref(false);
const myCourses = ref<MyCourse[]>([]);
const respondedIds = ref(new Set<string>());

const isTeacher = computed(() => user.value?.role === "teacher");
const isAdmin = computed(() => user.value?.role === "admin");

async function loadRequests() {
  loading.value = true;
  loadError.value = "";
  try {
    const res = await apiFetch("/api/requests");
    if (!res.ok) throw new Error(String(res.status));
    requests.value = await res.json();
  } catch (err) {
    console.error("Error loading requests:", err);
    loadError.value = "Could not load requests. Please try again later.";
  } finally {
    loading.value = false;
  }
}

onMounted(loadRequests);

const filteredRequests = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return requests.value.filter((r) => {
    if (subjectFilter.value !== "all" && r.subject !== subjectFilter.value) return false;
    if (!q) return true;
    return `${r.title} ${r.description} ${r.subject}`.toLowerCase().includes(q);
  });
});
const visibleRequests = computed(() => filteredRequests.value.slice(0, visibleCount.value));

// Start from the first page whenever the search or filter changes.
watch([searchQuery, subjectFilter], () => {
  visibleCount.value = PAGE_SIZE;
});

function initials(name?: string) {
  return (name || "Student").split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase();
}

function requireLogin(): boolean {
  if (isLoggedIn.value) return true;
  router.push({ path: "/login", query: { redirect: route.fullPath } });
  return false;
}

function openPostModal() {
  if (!requireLogin()) return;
  postError.value = "";
  showPostModal.value = true;
}

function handleCloseModal() {
  showPostModal.value = false;
  isSubmitted.value = false;
  postError.value = "";
  Object.assign(formData, { subject: "", title: "", description: "" });
}

async function handlePostSubmit(e: Event) {
  e.preventDefault();
  postError.value = "";
  posting.value = true;
  try {
    const res = await apiFetch("/api/requests", {
      method: "POST",
      body: JSON.stringify({ ...formData }),
    });
    if (!res.ok) {
      postError.value = await errorMessage(res, "Failed to create request");
      return;
    }
    await loadRequests();
    isSubmitted.value = true;
  } catch (err) {
    console.error(err);
    postError.value = "Failed to create request";
  } finally {
    posting.value = false;
  }
}

async function deleteRequest(id: string) {
  if (!confirm("Delete this request permanently?")) return;
  const res = await apiFetch(`/api/requests/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (res.ok) {
    requests.value = requests.value.filter((r) => r.id !== id);
  } else {
    alert("Could not delete the request.");
  }
}

async function openRespond(req: LearningRequest) {
  respondTarget.value = req;
  respondError.value = "";
  respondDone.value = false;
  Object.assign(respondForm, { message: "", courseId: "" });
  if (!myCourses.value.length) {
    const res = await apiFetch("/api/courses/my-listings");
    if (res.ok) {
      const list = (await res.json()) as MyCourse[];
      myCourses.value = list.filter((c) => c.status === "published");
    }
  }
}

function closeRespond() {
  respondTarget.value = null;
}

async function submitRespond() {
  const target = respondTarget.value;
  if (!target) return;
  respondError.value = "";
  if (!respondForm.message.trim()) {
    respondError.value = "Please write a short message.";
    return;
  }
  responding.value = true;
  try {
    const res = await apiFetch(`/api/requests/${encodeURIComponent(target.id)}/responses`, {
      method: "POST",
      body: JSON.stringify({ message: respondForm.message, courseId: respondForm.courseId || undefined }),
    });
    if (res.status === 409) respondedIds.value.add(target.id);
    if (!res.ok) {
      respondError.value = await errorMessage(res, "Could not send your response");
      return;
    }
    respondedIds.value.add(target.id);
    target.responseCount += 1;
    respondDone.value = true;
  } catch (err) {
    console.error(err);
    respondError.value = "Could not send your response";
  } finally {
    responding.value = false;
  }
}
</script>

<template>
  <Header />
  <div class="min-h-screen bg-gray-50 py-8">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="relative mb-8 overflow-hidden rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <div class="absolute right-0 top-0 h-64 w-64 -translate-y-1/2 translate-x-1/2 transform rounded-full bg-blue-50 opacity-70 mix-blend-multiply blur-3xl filter"></div>
        <div class="absolute bottom-0 left-0 h-64 w-64 -translate-x-1/2 translate-y-1/2 transform rounded-full bg-indigo-50 opacity-70 mix-blend-multiply blur-3xl filter"></div>
        <div class="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h1 class="mb-2 text-3xl font-bold text-gray-900">Learning Requests</h1>
            <p class="max-w-2xl text-lg text-gray-600">
              Tell teachers what you want to learn. Teachers can respond and point you to a course that covers it, or create one.
            </p>
          </div>
          <button
            type="button"
            class="flex flex-shrink-0 items-center justify-center rounded-lg bg-blue-600 px-6 py-3.5 font-bold text-white shadow-md transition-colors hover:bg-blue-700"
            @click="openPostModal"
          >
            <Plus class="mr-2 h-5 w-5" />
            Post Your Request
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-8 lg:flex-row">
        <div :class="isMobileFilterOpen ? 'block' : 'hidden lg:block'" class="flex-shrink-0 lg:w-64">
          <div class="sticky top-24 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div class="mb-4 flex items-center justify-between lg:hidden">
              <h2 class="text-lg font-bold">Filters</h2>
              <button type="button" class="text-sm text-gray-500" @click="isMobileFilterOpen = false">Close</button>
            </div>
            <h3 class="mb-3 font-semibold text-gray-900">Subject</h3>
            <div class="space-y-2">
              <label class="flex items-center">
                <input v-model="subjectFilter" type="radio" name="subject" value="all" class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span class="ml-2 text-sm text-gray-700">All Subjects</span>
              </label>
              <label v-for="subject in REQUEST_SUBJECTS" :key="subject" class="flex items-center">
                <input v-model="subjectFilter" type="radio" name="subject" :value="subject" class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span class="ml-2 text-sm text-gray-700">{{ subject }}</span>
              </label>
            </div>
          </div>
        </div>

        <div class="flex-grow">
          <div class="mb-6 flex flex-col gap-4 sm:flex-row">
            <div class="relative flex-grow">
              <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search class="h-5 w-5 text-gray-400" />
              </div>
              <input
                v-model="searchQuery"
                type="text"
                class="block w-full rounded-lg border border-gray-300 bg-white py-3 pl-10 pr-3 text-sm leading-5 shadow-sm transition-colors placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Search requests by keyword..."
              />
            </div>
            <button
              type="button"
              class="flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-3 font-medium text-gray-700 lg:hidden"
              @click="isMobileFilterOpen = !isMobileFilterOpen"
            >
              <Filter class="mr-2 h-5 w-5" />
              Filters
            </button>
          </div>

          <p class="mb-4 text-sm font-medium text-gray-600">
            {{ filteredRequests.length }} open request{{ filteredRequests.length === 1 ? "" : "s" }}
          </p>

          <div v-if="loading" class="rounded-xl border border-gray-200 bg-white px-6 py-16 text-center text-gray-500 animate-pulse">Loading requests…</div>
          <div v-else-if="loadError" class="rounded-xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-800">{{ loadError }}</div>
          <div v-else-if="!filteredRequests.length" class="rounded-xl border border-gray-200 bg-white px-6 py-16 text-center">
            <p class="font-bold text-gray-900">No requests found</p>
            <p class="mt-1 text-sm text-gray-500">
              {{ requests.length ? "Try a different subject or search term." : "Be the first to post what you want to learn." }}
            </p>
          </div>

          <div v-else class="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div
              v-for="req in visibleRequests"
              :key="req.id"
              class="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div class="mb-4 flex items-start justify-between">
                <span class="inline-flex items-center rounded-full border border-blue-100 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                  {{ req.subject }}
                </span>
                <div class="flex items-center gap-2">
                  <span class="text-xs text-gray-500">{{ new Date(req.createdAt).toLocaleDateString() }}</span>
                  <button
                    v-if="isAdmin"
                    type="button"
                    title="Delete request (admin)"
                    class="rounded-md p-1 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    @click="deleteRequest(req.id)"
                  >
                    <Trash2 class="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h3 class="mb-2 text-lg font-bold text-gray-900">{{ req.title }}</h3>
              <p class="mb-4 mt-1 flex-grow whitespace-pre-line text-sm text-gray-600 line-clamp-4">{{ req.description }}</p>

              <div class="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
                <div class="flex min-w-0 flex-1 items-center">
                  <div
                    class="mr-3 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold text-white shadow-inner"
                    :class="!req.student?.avatarUrl ? (req.student?.avatarColor || 'bg-blue-600') : ''"
                  >
                    <img v-if="req.student?.avatarUrl" :src="req.student.avatarUrl" class="h-full w-full object-cover" />
                    <span v-else>{{ initials(req.student?.name) }}</span>
                  </div>
                  <div class="min-w-0">
                    <p class="truncate text-sm font-bold text-gray-900">{{ req.student?.name || "Anonymous" }}</p>
                    <p class="text-xs text-gray-500">{{ req.responseCount }} response{{ req.responseCount === 1 ? "" : "s" }}</p>
                  </div>
                </div>

                <template v-if="isTeacher && req.student?.id !== user?.id">
                  <span v-if="respondedIds.has(req.id)" class="shrink-0 text-xs font-semibold text-green-600">✓ Responded</span>
                  <button
                    v-else
                    type="button"
                    class="flex shrink-0 items-center rounded-lg border border-blue-600 bg-white px-3 py-2 text-xs font-bold text-blue-600 shadow-2xs transition-colors hover:bg-blue-50"
                    @click="openRespond(req)"
                  >
                    <MessageSquare class="mr-1.5 h-3.5 w-3.5" />
                    Respond
                  </button>
                </template>
              </div>
            </div>
          </div>

          <div v-if="visibleRequests.length < filteredRequests.length" class="mt-10 flex justify-center">
            <button
              type="button"
              class="rounded-lg border border-gray-300 bg-white px-6 py-2.5 font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50"
              @click="visibleCount += PAGE_SIZE"
            >
              Load More Requests
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Post request -->
    <div v-if="showPostModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" @click.self="handleCloseModal">
      <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl" @click.stop>
        <div v-if="isSubmitted" class="p-8 text-center">
          <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <CheckCircle class="h-8 w-8 text-green-600" />
          </div>
          <h2 class="mb-2 text-xl font-bold text-gray-900">Request Posted!</h2>
          <p class="mb-6 text-gray-600">
            Teachers can now see your request and respond. You'll find their responses under My Requests in your dashboard.
          </p>
          <button type="button" class="rounded-lg bg-blue-600 px-6 py-3 font-bold text-white transition-colors hover:bg-blue-700" @click="handleCloseModal">Done</button>
        </div>
        <template v-else>
          <div class="flex items-center justify-between border-b border-gray-200 p-6">
            <h2 class="text-xl font-bold text-gray-900">Post a Learning Request</h2>
            <button type="button" class="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600" @click="handleCloseModal">
              <X class="h-5 w-5" />
            </button>
          </div>
          <form class="space-y-5 p-6" @submit="handlePostSubmit">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-gray-700">Subject <span class="text-red-500">*</span></label>
              <select v-model="formData.subject" required class="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Select a subject</option>
                <option v-for="s in REQUEST_SUBJECTS" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-gray-700">Title <span class="text-red-500">*</span></label>
              <input v-model="formData.title" type="text" required maxlength="150" placeholder="e.g., A beginner course on Python for data analysis" class="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-gray-700">Description <span class="text-red-500">*</span></label>
              <textarea v-model="formData.description" required rows="4" maxlength="2000" placeholder="What would you like to learn, and what's your current level?" class="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <p v-if="postError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ postError }}</p>
            <div class="flex gap-3 pt-2">
              <button type="button" class="flex-1 rounded-lg border border-gray-300 px-4 py-3 font-medium text-gray-700 transition-colors hover:bg-gray-50" @click="handleCloseModal">Cancel</button>
              <button type="submit" :disabled="posting" class="flex-1 rounded-lg bg-blue-600 px-4 py-3 font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-60">
                {{ posting ? "Posting..." : "Post Request" }}
              </button>
            </div>
          </form>
        </template>
      </div>
    </div>

    <!-- Respond (teachers) -->
    <div v-if="respondTarget" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" @click.self="closeRespond">
      <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl" @click.stop>
        <div v-if="respondDone" class="p-8 text-center">
          <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <CheckCircle class="h-8 w-8 text-green-600" />
          </div>
          <h2 class="mb-2 text-xl font-bold text-gray-900">Response sent</h2>
          <p class="mb-6 text-gray-600">{{ respondTarget.student?.name || "The student" }} will see your message under their requests.</p>
          <button type="button" class="rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700" @click="closeRespond">Done</button>
        </div>
        <template v-else>
          <div class="flex items-center justify-between border-b border-gray-200 p-6">
            <div class="min-w-0">
              <h2 class="text-xl font-bold text-gray-900">Respond to request</h2>
              <p class="truncate text-sm text-gray-500">{{ respondTarget.title }}</p>
            </div>
            <button type="button" class="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600" @click="closeRespond">
              <X class="h-5 w-5" />
            </button>
          </div>
          <div class="space-y-5 p-6">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-gray-700">Message <span class="text-red-500">*</span></label>
              <textarea v-model="respondForm.message" rows="4" maxlength="1000" placeholder="e.g., My course covers exactly this, starting from the basics." class="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-gray-700">Link one of your courses (optional)</label>
              <select v-model="respondForm.courseId" class="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">No course</option>
                <option v-for="c in myCourses" :key="c.id" :value="c.id">{{ c.title }}</option>
              </select>
            </div>
            <p v-if="respondError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ respondError }}</p>
            <div class="flex gap-3">
              <button type="button" class="flex-1 rounded-lg border border-gray-300 px-4 py-3 font-medium text-gray-700 hover:bg-gray-50" @click="closeRespond">Cancel</button>
              <button type="button" :disabled="responding" class="flex-1 rounded-lg bg-blue-600 px-4 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60" @click="submitRespond">
                {{ responding ? "Sending..." : "Send Response" }}
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
  <Footer />
</template>
