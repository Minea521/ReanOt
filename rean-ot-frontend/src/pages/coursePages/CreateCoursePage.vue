<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import {
  ArrowLeft as ArrowLeftIcon,
  Image as ImageIcon,
} from "lucide-vue-next";
import { apiFetch, getAccessToken } from "../../composables/api";
import { apiUrl } from "../../config";
import { useLangStore } from "../../stores/useLang";

const langStore = useLangStore();
const router = useRouter();

const courseData = ref({
  title: "",
  subtitle: "",
  description: "",
  category: "",
  level: "beginner",
  language: "khmer",
  price: "",
  thumbnail: null as File | null,
});

const submitting = ref(false);
const formError = ref("");
const acceptTerms = ref(false);
const categoryOptions = ["programming", "design", "business", "languages", "marketing", "music"] as const;

function uploadMultipart(path: string, file: File): Promise<Response> {
  const fd = new FormData();
  fd.append("file", file);
  const headers = new Headers();
  const t = getAccessToken();
  if (t) headers.set("Authorization", `Bearer ${t}`);
  return fetch(apiUrl(path), { method: "POST", body: fd, headers });
}

async function handleSubmit() {
  formError.value = "";
  if (!acceptTerms.value) {
    formError.value = langStore.t.terms.teacherMustAgree;
    return;
  }
  const price = Number(courseData.value.price);
  if (Number.isNaN(price) || price < 0) {
    formError.value = langStore.t.createCourse.invalidPrice;
    return;
  }

  const descriptionParts = [
    courseData.value.subtitle?.trim(),
    courseData.value.description.trim(),
    `Level: ${courseData.value.level}. Language: ${courseData.value.language}.`,
  ].filter(Boolean);
  let description = descriptionParts.join("\n\n");
  if (description.length > 8000) description = description.slice(0, 8000);

  submitting.value = true;
  const uploadErrors: string[] = [];

  try {
    const res = await apiFetch("/api/courses", {
      method: "POST",
      body: JSON.stringify({
        title: courseData.value.title.trim(),
        category: courseData.value.category,
        price,
        duration: "Self-paced",
        description,
        acceptTerms: true,
      }),
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string | string[] };
      const msg = err.message;
      formError.value = Array.isArray(msg) ? msg.join(", ") : msg || langStore.t.createCourse.createFailed;
      return;
    }

    const created = (await res.json()) as { id?: string };
    const courseId = created?.id;
    if (!courseId) {
      await router.push("/teacher");
      return;
    }

    // Upload Thumbnail if present
    if (courseData.value.thumbnail) {
      const tr = await uploadMultipart(
        `/api/courses/${encodeURIComponent(courseId)}/thumbnail/upload`,
        courseData.value.thumbnail
      );
      if (!tr.ok) {
        uploadErrors.push(langStore.t.createCourse.thumbnailFailed);
      }
    }

    if (uploadErrors.length) {
      sessionStorage.setItem("reanot_create_upload_warn", uploadErrors.join(" "));
    }

    await router.push(`/teacher/manage-course/${encodeURIComponent(courseId)}`);
  } catch (e) {
    formError.value = langStore.t.createCourse.networkError;
  } finally {
    submitting.value = false;
  }
}

const handleThumbnail = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) courseData.value.thumbnail = file;
};
</script>

<template>
  <div class="min-h-screen bg-gray-50 py-8">
    <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
      <div class="mb-8">
        <router-link to="/teacher" class="mb-4 inline-flex items-center text-blue-600 hover:text-blue-700">
          <ArrowLeftIcon class="mr-2 h-4 w-4" /> {{ langStore.t.dashboard.teacherDashboard }}
        </router-link>
        <h1 class="text-3xl font-bold text-gray-900">{{ langStore.t.createCourse.createTitle }}</h1>
      </div>

      <p v-if="formError" class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        {{ formError }}
      </p>

      <form class="space-y-8" @submit.prevent="handleSubmit">
        <!-- Basic Info Card -->
        <div class="rounded-xl border border-gray-200 bg-white p-8">
          <h2 class="mb-6 text-xl font-bold text-gray-900">{{ langStore.t.createCourse.basicInfo }}</h2>
          <div class="space-y-6">
            <div>
              <label class="mb-2 block text-sm font-medium text-gray-700">
                {{ langStore.t.createCourse.courseTitle }} <span class="text-red-500">*</span>
              </label>
              <input
                v-model="courseData.title"
                type="text"
                required
                :placeholder="langStore.t.createCourse.courseTitlePlaceholder"
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label class="mb-2 block text-sm font-medium text-gray-700">
                {{ langStore.t.createCourse.subtitle }}
              </label>
              <input
                v-model="courseData.subtitle"
                type="text"
                :placeholder="langStore.t.createCourse.subtitlePlaceholder"
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label class="mb-2 block text-sm font-medium text-gray-700">
                {{ langStore.t.createCourse.description }} <span class="text-red-500">*</span>
              </label>
              <textarea
                v-model="courseData.description"
                required
                rows="6"
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div class="grid gap-6 md:grid-cols-3">
              <div>
                <label class="mb-2 block text-sm font-medium text-gray-700">
                  {{ langStore.t.createCourse.category }} <span class="text-red-500">*</span>
                </label>
                <select
                  v-model="courseData.category"
                  required
                  class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{{ langStore.t.createCourse.selectCategory }}</option>
                  <option v-for="c in categoryOptions" :key="c" :value="c">{{ langStore.t.createCourse.categories[c] }}</option>
                </select>
              </div>
              <div>
                <label class="mb-2 block text-sm font-medium text-gray-700">
                  {{ langStore.t.createCourse.level }} <span class="text-red-500">*</span>
                </label>
                <select
                  v-model="courseData.level"
                  required
                  class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="beginner">{{ langStore.t.createCourse.beginner }}</option>
                  <option value="intermediate">{{ langStore.t.createCourse.intermediate }}</option>
                  <option value="advanced">{{ langStore.t.createCourse.advanced }}</option>
                </select>
              </div>
              <div>
                <label class="mb-2 block text-sm font-medium text-gray-700">
                  {{ langStore.t.createCourse.language }} <span class="text-red-500">*</span>
                </label>
                <select
                  v-model="courseData.language"
                  required
                  class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="khmer"> {{ langStore.t.createCourse.langKhmer }}</option>
                  <option value="english"> {{ langStore.t.createCourse.langEnglish }}</option>
                  <option value="both"> {{ langStore.t.createCourse.langBoth }}</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <!-- Media Assets Card (Thumbnail) -->
        <div class="rounded-xl border border-gray-200 bg-white p-8">
          <h2 class="mb-6 text-xl font-bold text-gray-900">{{ langStore.t.createCourse.courseMedia }}</h2>
          <div>
            <!-- Thumbnail Upload -->
            <div class="cursor-pointer rounded-xl border-2 border-dashed border-gray-300 p-6 text-center transition-colors hover:border-blue-500">
              <ImageIcon class="mx-auto mb-3 h-10 w-10 text-gray-400" />
              <p class="mb-1 font-medium text-gray-700">{{ langStore.t.createCourse.coverImage }}</p>
              <p class="mb-4 text-xs text-gray-500">{{ langStore.t.createCourse.coverImageHint }}</p>
              <input id="thumbnail-upload" type="file" accept="image/*" class="hidden" @change="handleThumbnail" />
              <label for="thumbnail-upload" class="inline-block cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                {{ langStore.t.createCourse.chooseImage }}
              </label>
              <p v-if="courseData.thumbnail" class="mt-3 text-xs font-semibold text-green-600">✓ {{ courseData.thumbnail.name }}</p>
            </div>
          </div>
        </div>

        <!-- Price Card -->
        <div class="rounded-xl border border-gray-200 bg-white p-8">
          <h2 class="mb-6 text-xl font-bold text-gray-900">{{ langStore.t.common.price }}</h2>
          <div class="max-w-md">
            <label class="mb-2 block text-sm font-medium text-gray-700">
              {{ langStore.t.createCourse.price }} <span class="text-red-500">*</span>
            </label>
            <div class="relative">
              <span class="absolute left-4 top-1/2 -translate-y-1/2 font-medium text-gray-500">$</span>
              <input
                v-model="courseData.price"
                type="number"
                required
                min="0"
                step="0.01"
                placeholder="0.00"
                class="block w-full rounded-lg border border-gray-300 py-3 pl-8 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <p class="mt-2 text-sm text-gray-500">{{ langStore.t.createCourse.pricePlaceholder }}</p>
          </div>
        </div>

        <!-- Teacher Agreement -->
        <div class="rounded-xl border border-gray-200 bg-white p-8">
          <h2 class="mb-4 text-xl font-bold text-gray-900">{{ langStore.t.terms.teacherSummaryTitle }}</h2>
          <ul class="mb-4 list-disc space-y-2 pl-5 text-sm text-gray-600">
            <li v-for="(line, i) in langStore.t.terms.teacherSummary" :key="i">{{ line }}</li>
          </ul>
          <router-link to="/terms#teacher" target="_blank" class="mb-5 inline-block text-sm font-semibold text-blue-600 hover:underline">
            {{ langStore.t.terms.readFullTeacher }}
          </router-link>
          <label class="flex cursor-pointer items-start gap-3 rounded-lg bg-gray-50 p-4">
            <input v-model="acceptTerms" type="checkbox" class="mt-0.5 h-4 w-4 rounded text-blue-600" />
            <span class="text-sm font-medium text-gray-800">{{ langStore.t.terms.teacherAgree }}</span>
          </label>
        </div>

        <!-- Actions -->
        <div class="flex justify-end gap-4">
          <router-link to="/teacher" class="rounded-lg border border-gray-300 px-6 py-3 font-medium text-gray-700 hover:bg-gray-50">
            {{ langStore.t.common.cancel }}
          </router-link>
          <button
            type="submit"
            :disabled="submitting || !acceptTerms"
            class="rounded-lg bg-blue-600 px-6 py-3 font-bold text-white shadow-md hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {{ submitting ? langStore.t.createCourse.saving : langStore.t.createCourse.submitCourse }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>