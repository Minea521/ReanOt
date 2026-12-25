<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { Search, Clock, Eye, CheckCircle, FileText, AlertCircle } from "lucide-vue-next";
import Header from "@/components/Header.vue";
import Footer from "@/components/Footer.vue";

import { 
  useTeacherApplications, 
  type ApplicationStatus, 
  type TeacherApplication,
  fetchAdminApplicationById
} from "@/composables/teacher-application";

const { 
  applications, 
  loading, 
  pendingCount, 
  approvedCount, 
  rejectedCount, 
  fetchAdminApplications, 
  approveApplication, 
  rejectApplication 
} = useTeacherApplications();

const activeTab = ref<ApplicationStatus>("pending");
const searchQuery = ref("");
const errorNotification = ref("");

const selectedApplication = ref<TeacherApplication | null>(null);
const showDetailModal = ref(false);
const modalLoading = ref(false); // 👈 Track single fetch animation loading states
const reviewNotes = ref("");

const tabs: { id: ApplicationStatus; label: string }[] = [
  { id: "pending", label: "Pending Applications" },
  { id: "approved", label: "Approved Teachers" },
  { id: "rejected", label: "Rejected Applications" },
];

onMounted(async () => {
  try {
    await fetchAdminApplications();
  } catch (err: any) {
    errorNotification.value = err.message || "Failed to communicate with backend API.";
  }
});

const filteredApplications = computed(() =>
  applications.value.filter(
    (app) =>
      app.status === activeTab.value &&
      (!searchQuery.value ||
        app.user?.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
        app.user?.email.toLowerCase().includes(searchQuery.value.toLowerCase()))
  )
);

// 👈 UPDATED: Fetches the application with the live MinIO URL before opening the modal
async function openDetails(app: TeacherApplication) {
  modalLoading.value = true;
  errorNotification.value = "";
  try {
    const fullAppDetails = await fetchAdminApplicationById(app.id);
    selectedApplication.value = fullAppDetails;
    reviewNotes.value = fullAppDetails.reviewNotes || "";
    showDetailModal.value = true;
  } catch (err: any) {
    errorNotification.value = err.message || "Could not generate download signature links for this file.";
  } finally {
    modalLoading.value = false;
  }
}

async function handleApprove(id: string) {
  if (!confirm("Are you sure you want to approve this instructor application?")) return;
  try {
    await approveApplication(id);
    showDetailModal.value = false;
  } catch (err: any) {
    alert(err.message);
  }
}

async function handleReject(id: string) {
  if (!reviewNotes.value.trim()) {
    alert("Please provide rejection notes justifying why this application is denied.");
    return;
  }
  if (!confirm("Reject this application profile?")) return;
  try {
    await rejectApplication(id, reviewNotes.value);
    showDetailModal.value = false;
  } catch (err: any) {
    alert(err.message);
  }
}

function viewFileDirectly(url: string | undefined) {
  if (!url) {
    alert("Storage URL signature could not be verified.");
    return;
  }
  window.open(url, "_blank"); // 👈 Opens file natively inside browser tab space
}

function formatDate(dStr: string) {
  return new Date(dStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex flex-col">

    <main class="flex-grow max-w-7xl w-full mx-auto px-4 py-8">
      <div class="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 class="text-2xl font-black text-gray-900">Instructor Application Portals</h1>
          <p class="text-sm text-gray-500">Review onboarding documents, evaluate candidate profiles, and authorize system access tiers.</p>
        </div>

        <div class="flex items-center space-x-2 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-sm w-full sm:w-72">
          <Search class="w-4 h-4 text-gray-400" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Filter candidates..."
            class="bg-transparent text-sm text-gray-900 outline-none w-full"
          />
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div class="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center">
          <div class="p-3 rounded-xl bg-amber-50 text-amber-600 mr-4"><Clock class="w-6 h-6" /></div>
          <div>
            <p class="text-xs font-bold text-gray-400 uppercase tracking-wider">Awaiting Verification</p>
            <p class="text-2xl font-black text-gray-900">{{ pendingCount }}</p>
          </div>
        </div>
        <div class="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center">
          <div class="p-3 rounded-xl bg-emerald-50 text-emerald-600 mr-4"><CheckCircle class="w-6 h-6" /></div>
          <div>
            <p class="text-xs font-bold text-gray-400 uppercase tracking-wider">Active Teachers</p>
            <p class="text-2xl font-black text-gray-900">{{ approvedCount }}</p>
          </div>
        </div>
        <div class="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center">
          <div class="p-3 rounded-xl bg-rose-50 text-rose-600 mr-4"><AlertCircle class="w-6 h-6" /></div>
          <div>
            <p class="text-xs font-bold text-gray-400 uppercase tracking-wider">Rejected Proposals</p>
            <p class="text-2xl font-black text-gray-900">{{ rejectedCount }}</p>
          </div>
        </div>
      </div>

      <div v-if="errorNotification" class="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-semibold">
        ⚠️ Warning: {{ errorNotification }}
      </div>

      <div class="border-b border-gray-200 mb-6 flex space-x-6">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="[
            'pb-3 text-sm font-bold border-b-2 transition-colors relative',
            activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          ]"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-400 uppercase tracking-wider">
                <th class="px-6 py-4">Applicant Profile</th>
                <th class="px-6 py-4">Email Coordinates</th>
                <th class="px-6 py-4">Filing Date</th>
                <th class="px-6 py-4 text-right">Operational Review</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-sm text-gray-700">
              <tr v-if="loading || modalLoading">
                <td colspan="4" class="px-6 py-12 text-center text-gray-400 font-medium animate-pulse">
                  Syncing structural database records with container environment networks...
                </td>
              </tr>
              <tr v-else-if="filteredApplications.length === 0">
                <td colspan="4" class="px-6 py-12 text-center text-gray-400">
                  No applicant listings match this targeted directory tier profile group.
                </td>
              </tr>
              <tr v-for="app in filteredApplications" :key="app.id" class="hover:bg-gray-50/50 transition-colors">
                <td class="px-6 py-4">
                  <div class="flex items-center">
                    <div :class="['w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-black mr-3 shadow-sm overflow-hidden', !app.user?.avatarUrl ? (app.user?.avatarColor || 'bg-blue-600') : '']">
                      <img v-if="app.user?.avatarUrl" :src="app.user.avatarUrl" class="w-full h-full object-cover" />
                      <span v-else>{{ app.user?.avatar || '?' }}</span>
                    </div>
                    <span class="font-bold text-gray-900">{{ app.user?.name }}</span>
                  </div>
                </td>
                <td class="px-6 py-4 font-mono text-xs text-gray-500">{{ app.user?.email }}</td>
                <td class="px-6 py-4 text-gray-500">{{ formatDate(app.appliedAt) }}</td>
                <td class="px-6 py-4 text-right">
                  <button
                    @click="openDetails(app)"
                    :disabled="modalLoading"
                    class="inline-flex items-center px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-2xs disabled:opacity-50"
                  >
                    <Eye class="w-3.5 h-3.5 mr-1.5 text-gray-400" />
                    Audit File
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>

    <div v-if="showDetailModal && selectedApplication" class="fixed inset-0 z-50 overflow-y-auto bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl border border-gray-200 shadow-xl max-w-lg w-full overflow-hidden transform transition-all">
        <div class="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h3 class="text-lg font-black text-gray-900">Credential Evaluation Workspace</h3>
          <button @click="showDetailModal = false" class="text-gray-400 hover:text-gray-600 font-bold text-xl">&times;</button>
        </div>

        <div class="p-6 space-y-6">
          <div class="flex items-center p-4 bg-gray-50 border border-gray-100 rounded-xl">
            <div :class="['w-12 h-12 rounded-xl flex items-center justify-center text-white text-lg font-black mr-4 shadow-sm overflow-hidden', !selectedApplication.user?.avatarUrl ? (selectedApplication.user?.avatarColor || 'bg-blue-600') : '']">
              <img v-if="selectedApplication.user?.avatarUrl" :src="selectedApplication.user.avatarUrl" class="w-full h-full object-cover" />
              <span v-else>{{ selectedApplication.user?.avatar || '?' }}</span>
            </div>
            <div>
              <h4 class="font-bold text-gray-900 text-base">{{ selectedApplication.user?.name }}</h4>
              <p class="text-xs text-gray-500 font-mono">{{ selectedApplication.user?.email }}</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-400 uppercase tracking-wider">Contact Phone</label>
              <p class="text-sm text-gray-900 bg-gray-50 p-3 border border-gray-100 rounded-xl font-medium">
                {{ selectedApplication.phone || 'N/A' }}
              </p>
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-400 uppercase tracking-wider">Professional Bio</label>
              <div class="text-sm text-gray-700 bg-gray-50 p-3 border border-gray-100 rounded-xl h-24 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                {{ selectedApplication.bio || 'No biography provided.' }}
              </div>
            </div>
          </div>

          <div class="space-y-2">
            <label class="text-xs font-bold text-gray-400 uppercase tracking-wider">Onboarding Assets</label>
            <button
              type="button"
              @click="viewFileDirectly(selectedApplication.downloadUrl)"
              class="w-full flex items-center justify-between p-3 border border-blue-200 bg-blue-50/50 hover:bg-blue-50 text-blue-700 rounded-xl transition-colors font-semibold group text-sm"
            >
              <div class="flex items-center">
                <FileText class="w-5 h-5 mr-3 text-blue-500" />
                <span class="truncate">Candidate_Credentials_Verification_Doc.pdf</span>
              </div>
              <span class="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded-md group-hover:bg-blue-200 transition-colors">Launch Reader</span>
            </button>
          </div>

          <div v-if="selectedApplication.status === 'pending'" class="space-y-2">
            <label class="text-xs font-bold text-gray-400 uppercase tracking-wider">Reviewer Evaluation Logs</label>
            <textarea
              v-model="reviewNotes"
              placeholder="Provide context or decision criteria backing up the verification status outcome change..."
              rows="3"
              class="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            ></textarea>
          </div>
          <div v-else class="p-4 bg-gray-50 border border-gray-200 rounded-xl text-sm space-y-2">
            <p class="text-gray-700"><strong>Verification State:</strong> <span class="capitalize font-bold">{{ selectedApplication.status }}</span></p>
            <p v-if="selectedApplication.reviewNotes" class="text-gray-700"><strong>Decision Memo Notes:</strong> {{ selectedApplication.reviewNotes }}</p>
          </div>
        </div>

        <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex gap-3">
          <button
            type="button"
            v-if="selectedApplication.status === 'pending'"
            @click="handleReject(selectedApplication.id)"
            class="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700 transition-colors shadow-sm shadow-rose-600/10"
          >
            Deny Application
          </button>
          <button
            type="button"
            v-if="selectedApplication.status === 'pending'"
            @click="handleApprove(selectedApplication.id)"
            class="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition-colors shadow-sm shadow-emerald-600/10"
          >
            Authorize Access Tier
          </button>
          <button
            type="button"
            @click="showDetailModal = false"
            class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-2xs"
          >
            Close Sheet
          </button>
        </div>
      </div>
    </div>
  </div>
</template>