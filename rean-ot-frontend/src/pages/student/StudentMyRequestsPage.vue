<script setup lang="ts">
import {
  MessageCircle as MessageCircleIcon,
  Plus as PlusIcon,
  Clock as ClockIcon,
  X as XIcon,
} from "lucide-vue-next";
import { apiFetch } from "../../composables/api";
import {
  MAX_OPEN_REQUESTS,
  REQUEST_SUBJECTS,
  errorMessage,
  type LearningRequest,
  type RequestResponseView,
} from "../../composables/requests";
import { ref, computed, onMounted } from "vue";

const showModal = ref(false);
const createError = ref("");
const creating = ref(false);
const closingId = ref<string | null>(null);

const newRequest = ref({ subject: "", title: "", description: "" });

const requests = ref<LearningRequest[]>([]);
const loading = ref(true);
const openCount = computed(() => requests.value.filter((r) => r.status === "open").length);
const atLimit = computed(() => openCount.value >= MAX_OPEN_REQUESTS);

// Responses panel
const viewing = ref<LearningRequest | null>(null);
const responses = ref<RequestResponseView[]>([]);
const responsesLoading = ref(false);
const responsesError = ref("");

const loadRequests = async () => {
  try {
    const res = await apiFetch("/api/requests/my");
    if (!res.ok) throw new Error("Failed to load requests");
    requests.value = await res.json();
  } catch (error) {
    console.error("Failed to load requests:", error);
  } finally {
    loading.value = false;
  }
};

onMounted(loadRequests);

function openModal() {
  createError.value = "";
  showModal.value = true;
}

const createRequest = async () => {
  createError.value = "";
  const r = newRequest.value;
  if (!r.subject || !r.title.trim() || !r.description.trim()) {
    createError.value = "Please fill in the subject, title and description.";
    return;
  }
  creating.value = true;
  try {
    const res = await apiFetch("/api/requests", { method: "POST", body: JSON.stringify(r) });
    if (!res.ok) {
      createError.value = await errorMessage(res, "Failed to create request");
      return;
    }
    await loadRequests();
    newRequest.value = { subject: "", title: "", description: "" };
    showModal.value = false;
  } catch (error) {
    console.error(error);
    createError.value = "Failed to create request";
  } finally {
    creating.value = false;
  }
};

async function closeRequest(req: LearningRequest) {
  if (!confirm(`Close "${req.title}"? It will no longer be shown on the public request board.`)) return;
  closingId.value = req.id;
  try {
    const res = await apiFetch(`/api/requests/${encodeURIComponent(req.id)}/close`, { method: "PATCH" });
    if (!res.ok) throw new Error("Failed to close request");
    req.status = "closed";
  } catch (error) {
    console.error(error);
    alert("Could not close the request. Please try again.");
  } finally {
    closingId.value = null;
  }
}

async function viewResponses(req: LearningRequest) {
  viewing.value = req;
  responses.value = [];
  responsesError.value = "";
  responsesLoading.value = true;
  try {
    const res = await apiFetch(`/api/requests/${encodeURIComponent(req.id)}/responses`);
    if (!res.ok) throw new Error(await errorMessage(res, "Could not load responses"));
    responses.value = await res.json();
  } catch (error: any) {
    responsesError.value = error?.message || "Could not load responses";
  } finally {
    responsesLoading.value = false;
  }
}

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase();
}

const statusColor = (status: string) =>
  ({
    open: "bg-blue-100 text-blue-700",
    closed: "bg-gray-100 text-gray-600",
  })[status] || "bg-gray-100 text-gray-600";
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">My Requests</h2>
        <p class="text-sm text-gray-500">
          {{ openCount }} / {{ MAX_OPEN_REQUESTS }} open
          <span v-if="atLimit"> · close a request to post a new one</span>
        </p>
      </div>

      <button
        :disabled="atLimit"
        @click="openModal"
        class="inline-flex items-center px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <PlusIcon class="w-4 h-4 mr-2" />
        New Request
      </button>
    </div>

    <div v-if="loading" class="bg-white border rounded-xl p-10 text-center text-gray-500 animate-pulse">Loading…</div>
    <div v-else-if="requests.length === 0" class="bg-white border rounded-xl p-10 text-center">
      <p class="text-gray-500">You haven't created any requests yet.</p>
    </div>

    <div class="space-y-4">
      <div v-for="req in requests" :key="req.id" class="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div class="mb-3">
          <div class="flex items-center gap-2 mb-1">
            <span class="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-medium">{{ req.subject }}</span>
            <span :class="['text-xs font-bold px-2.5 py-0.5 rounded-full', statusColor(req.status)]">
              {{ req.status.charAt(0).toUpperCase() + req.status.slice(1) }}
            </span>
          </div>
          <h3 class="font-bold text-gray-900">{{ req.title }}</h3>
        </div>

        <p class="text-sm text-gray-600 mb-4 whitespace-pre-line">{{ req.description }}</p>

        <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500">
          <div class="flex items-center gap-3">
            <span class="flex items-center">
              <ClockIcon class="w-3.5 h-3.5 mr-1" />
              {{ new Date(req.createdAt).toLocaleDateString() }}
            </span>
            <span class="flex items-center">
              <MessageCircleIcon class="w-3.5 h-3.5 mr-1" />
              {{ req.responseCount }} response{{ req.responseCount === 1 ? "" : "s" }}
            </span>
          </div>

          <div class="flex gap-2">
            <button
              v-if="req.responseCount > 0"
              @click="viewResponses(req)"
              class="px-3 py-1.5 bg-blue-50 text-blue-600 text-xs font-medium rounded-lg hover:bg-blue-100"
            >
              View Responses
            </button>
            <button
              v-if="req.status === 'open'"
              :disabled="closingId === req.id"
              @click="closeRequest(req)"
              class="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              {{ closingId === req.id ? "Closing..." : "Close" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Request Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" @click.self="showModal = false">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-xl font-bold text-gray-900 mb-4">Create New Request</h3>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Subject <span class="text-red-500">*</span></label>
            <select v-model="newRequest.subject" class="block w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select a subject</option>
              <option v-for="s in REQUEST_SUBJECTS" :key="s" :value="s">{{ s }}</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Title <span class="text-red-500">*</span></label>
            <input
              v-model="newRequest.title"
              type="text"
              maxlength="150"
              placeholder="e.g. A beginner course on Python"
              class="block w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Description <span class="text-red-500">*</span></label>
            <textarea
              v-model="newRequest.description"
              rows="4"
              maxlength="2000"
              placeholder="What would you like to learn, and what's your current level?"
              class="block w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <p v-if="createError" class="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ createError }}</p>

        <div class="flex gap-3 mt-6">
          <button @click="showModal = false" class="flex-1 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50">Cancel</button>
          <button
            :disabled="creating"
            @click="createRequest"
            class="flex-1 py-2.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:opacity-60"
          >
            {{ creating ? "Posting..." : "Post Request" }}
          </button>
        </div>
      </div>
    </div>

    <!-- Responses -->
    <div v-if="viewing" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" @click.self="viewing = null">
      <div class="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div class="flex items-center justify-between border-b border-gray-200 p-6">
          <div class="min-w-0">
            <h3 class="text-xl font-bold text-gray-900">Responses</h3>
            <p class="truncate text-sm text-gray-500">{{ viewing.title }}</p>
          </div>
          <button class="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600" @click="viewing = null">
            <XIcon class="h-5 w-5" />
          </button>
        </div>
        <div class="space-y-4 p-6">
          <p v-if="responsesLoading" class="text-center text-sm text-gray-500 animate-pulse">Loading…</p>
          <p v-else-if="responsesError" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ responsesError }}</p>
          <p v-else-if="!responses.length" class="text-center text-sm text-gray-500">No responses yet.</p>
          <div v-for="r in responses" :key="r.id" class="rounded-xl border border-gray-200 p-4">
            <div class="mb-2 flex items-center justify-between gap-3">
              <div class="flex min-w-0 items-center">
                <div :class="['mr-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white', r.teacher.avatarColor]">
                  {{ initials(r.teacher.name) }}
                </div>
                <router-link
                  v-if="r.teacher.profileId"
                  :to="`/teacher/profile/${r.teacher.profileId}`"
                  class="truncate text-sm font-bold text-gray-900 hover:text-blue-600"
                >{{ r.teacher.name }}</router-link>
                <span v-else class="truncate text-sm font-bold text-gray-900">{{ r.teacher.name }}</span>
              </div>
              <span class="shrink-0 text-xs text-gray-400">{{ new Date(r.createdAt).toLocaleDateString() }}</span>
            </div>
            <p class="whitespace-pre-line text-sm text-gray-600">{{ r.message }}</p>
            <router-link
              v-if="r.course"
              :to="`/course/${r.course.id}`"
              class="mt-3 flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
            >
              <span class="truncate">📚 {{ r.course.title }}</span>
              <span class="ml-3 shrink-0">{{ r.course.price > 0 ? `$${r.course.price.toFixed(2)}` : "Free" }}</span>
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
