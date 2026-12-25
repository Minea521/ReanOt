<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { useRouter } from "vue-router";
import { Upload, CheckCircle, Clock, FileText } from "lucide-vue-next";
import Header from "@/components/Header.vue";
import Footer from "@/components/Footer.vue";
import { useAuth } from "@/composables/useAuth";
import { 
  submitTeacherApplication, 
  uploadApplicationPDF,
  getMyApplication,
  type TeacherApplication 
} from "@/composables/teacher-application";

const { user } = useAuth();
const router = useRouter();

const form = reactive({
  username: "",
  email: "",
  phone: "",
  bio: "",
});

const pdfFile = ref<File | null>(null);
const loading = ref(false);
const success = ref(false);
const error = ref("");
const existingApplication = ref<TeacherApplication | null>(null);

onMounted(async () => {
  if (!user.value) {
    router.push("/login");
    return;
  }

  form.username = user.value.name || "";
  form.email = user.value.email || "";

  await checkExistingApplication();
});

async function checkExistingApplication() {
  try {
    const app = await getMyApplication();
    if (app && typeof app === 'object' && 'status' in app) {
      existingApplication.value = app;
      success.value = true;
    }
  } catch (e) {
  }
}

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];

  if (!file) return;

  if (file.type !== "application/pdf") {
    error.value = "Please select a valid PDF file document.";
    pdfFile.value = null;
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    error.value = "File payload size must be less than 10MB bounds.";
    pdfFile.value = null;
    return;
  }

  error.value = "";
  pdfFile.value = file;
};

const viewOwnFileDirectly = () => {
  if (existingApplication.value?.downloadUrl) {
    window.open(existingApplication.value.downloadUrl, '_blank');
  } else {
    alert("Unable to fetch secure preview link right now. Please try reloading.");
  }
};

const submit = async () => {
  error.value = "";

  if (!form.username.trim()) {
    error.value = "Username parameters are required.";
    return;
  }
  if (!form.email.trim()) {
    error.value = "Email address fields are required.";
    return;
  }
  if (!form.phone.trim()) {
    error.value = "Phone number tracking inputs are required.";
    return;
  }
  if (!form.bio.trim()) {
    error.value = "Professional bio descriptions are required.";
    return;
  }
  if (!pdfFile.value) {
    error.value = "Please attach your verification CV PDF portfolio.";
    return;
  }

  loading.value = true;

  try {
    const pdfFileKey = await uploadApplicationPDF(pdfFile.value);
    await submitTeacherApplication(pdfFileKey, form.bio, form.phone);
    await checkExistingApplication();
  } catch (e: any) {
    error.value = e.message || "Failed to process storage network requests.";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen bg-white">
    <Header />
    <div class="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="grid gap-8 lg:grid-cols-3">
        <div class="lg:col-span-1">
          <div class="sticky top-6">
            <h3 class="mb-4 text-lg font-bold text-gray-900">
              Application Requirements
            </h3>
            <div class="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-6">
              <div>
                <h4 class="mb-2 font-semibold text-gray-900">📋 Your PDF should include:</h4>
                <ul class="space-y-2 text-sm text-gray-600">
                  <li>✓ Username & contact info</li>
                  <li>✓ Professional bio (2-3 paragraphs)</li>
                  <li>✓ Teaching subjects/expertise</li>
                  <li>✓ Education & certifications</li>
                  <li>✓ Teaching experience</li>
                  <li>✓ Why you want to teach</li>
                </ul>
              </div>
              <div class="border-t border-gray-200 pt-4">
                <p class="text-xs text-gray-500">
                  ⏱️ <strong>Review time:</strong> 2-5 business days
                </p>
                <p class="mt-2 text-xs text-gray-500">
                  📧 <strong>Notification:</strong> You'll receive an email with the decision
                </p>
              </div>
            </div>
          </div>
        </div>

        <div class="lg:col-span-2">
          <div class="mb-8">
            <h1 class="mb-2 text-3xl font-bold text-gray-900">
              Apply to Become a Teacher
            </h1>
            <p class="text-gray-600">
              Join our community of educators. Fill out the form below and upload your CV.
            </p>
          </div>

          <div
            v-if="success && existingApplication"
            class="mb-8 rounded-xl border border-blue-200 bg-blue-50 p-6 space-y-4"
          >
            <div class="flex items-start gap-3">
              <Clock class="h-8 w-8 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 class="font-bold text-blue-900">Application Tracking Workspace Active</h3>
                <p class="mt-2 text-sm text-blue-800">
                  <strong>Current System Evaluation Status:</strong> 
                  <span v-if="existingApplication.status === 'pending'" class="font-bold text-amber-600">⏳ Pending Verification</span>
                  <span v-else-if="existingApplication.status === 'approved'" class="font-bold text-green-600">✅ Authorized Teacher Access Tier</span>
                  <span v-else class="font-bold text-red-600">❌ Application Denied</span>
                </p>
                <p class="mt-2 text-sm text-blue-700">
                  Our administrators evaluate portfolios against system structural criteria. Verification updates dispatch within 2-5 business intervals.
                </p>

                <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-blue-100/50 p-4 rounded-xl border border-blue-200/50">
                  <div>
                    <p class="text-[10px] font-black text-blue-600 uppercase tracking-widest">Contact Phone</p>
                    <p class="text-sm text-blue-900 font-bold">{{ existingApplication.phone }}</p>
                  </div>
                  <div>
                    <p class="text-[10px] font-black text-blue-600 uppercase tracking-widest">Submitted Bio</p>
                    <p class="text-sm text-blue-900 line-clamp-2 italic">"{{ existingApplication.bio }}"</p>
                  </div>
                </div>
              </div>
            </div>

            <div class="border-t border-blue-200/60 pt-4">
              <button
                type="button"
                @click="viewOwnFileDirectly"
                class="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-white border border-blue-300 rounded-xl text-blue-700 font-bold hover:bg-blue-50 transition-colors shadow-2xs text-sm"
              >
                <FileText class="w-4 h-4 text-blue-500" />
                View Submitted Document PDF
              </button>
            </div>
          </div>

          <div v-if="error" class="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800 font-semibold">
            ⚠️ {{ error }}
          </div>

          <form v-if="!success" class="space-y-6 rounded-xl border border-gray-200 bg-white p-8" @submit.prevent="submit">
            <div>
              <label class="block text-sm font-bold text-gray-700">Username *</label>
              <input
                v-model="form.username"
                type="text"
                readonly
                class="mt-2 w-full rounded-lg border border-gray-300 px-4 py-2 bg-gray-50 cursor-not-allowed focus:outline-none text-sm text-gray-500"
                placeholder="Username"
              />
            </div>

            <div>
              <label class="block text-sm font-bold text-gray-700">Email Address *</label>
              <input
                v-model="form.email"
                type="email"
                readonly
                class="mt-2 w-full rounded-lg border border-gray-300 px-4 py-2 bg-gray-50 cursor-not-allowed focus:outline-none text-sm text-gray-500"
                placeholder="your.email@example.com"
              />
            </div>

            <div>
              <label class="block text-sm font-bold text-gray-700">Phone Number *</label>
              <input
                v-model="form.phone"
                type="tel"
                class="mt-2 w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                placeholder="Contact line digits matching country area indices"
              />
            </div>

            <div>
              <label class="block text-sm font-bold text-gray-700">Professional Bio Description *</label>
              <p class="mt-1 text-xs text-gray-400">Introduce your target instructional focus parameters, subject mastery, or teaching style objectives.</p>
              <textarea
                v-model="form.bio"
                rows="4"
                class="mt-2 w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                placeholder="Outline pedagogical metrics..."
              ></textarea>
            </div>

            <div>
              <label class="block text-sm font-bold text-gray-700">Upload Credentials Folder (PDF Format) *</label>
              <div class="mt-3 flex items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 px-6 py-8 hover:border-blue-500 hover:bg-blue-50/50 transition-all">
                <label class="flex flex-col items-center justify-center w-full cursor-pointer">
                  <Upload class="h-7 w-7 text-gray-400 mb-2" />
                  <span class="text-xs font-bold text-gray-700 max-w-xs text-center truncate">
                    {{ pdfFile ? pdfFile.name : "Click to select local disk files or drop target document here" }}
                  </span>
                  <span class="mt-1 text-[10px] text-gray-400 tracking-wider">PDF files up to 10MB bounds</span>
                  <input
                    type="file"
                    accept=".pdf"
                    class="hidden"
                    @change="handleFileSelect"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              :disabled="loading || success"
              class="w-full rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition-all hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400"
            >
              {{ loading ? "Piping assets to storage buckets..." : "Submit Verification Profile" }}
            </button>
          </form>
        </div>
      </div>
    </div>
    <Footer />
  </div>
</template>