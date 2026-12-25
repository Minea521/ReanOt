<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import {
  ArrowLeft as ArrowLeftIcon,
  Plus as PlusIcon,
  X as XIcon,
  GripVertical as GripVerticalIcon,
  PlayCircle as PlayCircleIcon,
  FileText as FileTextIcon,
  Image as ImageIcon,
} from "lucide-vue-next";
import { apiFetch, getAccessToken } from "@/composables/api";
import { apiUrl } from "@/config";

type LessonDraft = {
  id: string;
  title: string;
  duration: string;
  description: string;
  videoFile: File | null;
  pdfFile: File | null;
  resourceFiles: File[];
};

const router = useRouter();

const courseData = ref({
  title: "",
  subtitle: "",
  description: "",
  category: "",
  level: "beginner",
  language: "khmer",
  price: "",
  duration:"",
  courseType: "recorded",
  thumbnail: null as File | null,
  previewVideo: null as File | null,  
});

const lessons = ref<LessonDraft[]>([
  { id: "1", title: "", duration: "", description: "", videoFile: null, pdfFile: null, resourceFiles: [] },
]);

const submitting = ref(false);
const formError = ref("");

const addLesson = () => {
  lessons.value.push({
    id: Date.now().toString(),
    title: "",
    duration: "",
    description: "",
    videoFile: null,
    pdfFile: null,
    resourceFiles: [],
  });
};

const removeLesson = (id: string) => {
  if (lessons.value.length > 1) lessons.value = lessons.value.filter((l) => l.id !== id);
};

function buildDurationField(): string {
  const duration = courseData.value.duration.trim() || "Self-paced";
  return duration;
}

function onLessonVideo(ev: Event, lesson: LessonDraft) {
  const input = ev.target as HTMLInputElement;
  const f = input.files?.[0];
  lesson.videoFile = f ?? null;
}

function onLessonPdf(ev: Event, lesson: LessonDraft) {
  const input = ev.target as HTMLInputElement;
  const f = input.files?.[0];
  lesson.pdfFile = f ?? null;
}

function onLessonResources(ev: Event, lesson: LessonDraft) {
  const input = ev.target as HTMLInputElement;
  lesson.resourceFiles = input.files ? Array.from(input.files) : [];
}

function uploadMultipart(path: string, file: File): Promise<Response> {
  const fd = new FormData();
  fd.append("file", file);
  const headers = new Headers();
  const t = getAccessToken();
  if (t) headers.set("Authorization", `Bearer ${t}`);
  return fetch(apiUrl(path), { method: "POST", body: fd, headers });
}

const handlePreviewVideo = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) courseData.value.previewVideo = file;
};

async function handleSubmit() {
  formError.value = "";
  const price = Number(courseData.value.price);
  if (Number.isNaN(price) || price < 0) {
    formError.value = "Please enter a valid price.";
    return;
  }

  const filledLessons = lessons.value.filter((l) => l.title.trim());
  if (filledLessons.length === 0) {
    formError.value = "Add at least one lesson with a title.";
    return;
  }

  const duration = buildDurationField();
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
        duration,
        description,
        courseType: courseData.value.courseType,
      }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string | string[] };
      const msg = err.message;
      formError.value = Array.isArray(msg)
        ? msg.join(", ")
        : msg || `Could not create course (${res.status}). Log in as a teacher if you see 401.`;
      return;
    }

    const created = (await res.json()) as { id?: string };
    const courseId = created?.id;
    if (!courseId) {
      await router.push("/teacher");
      return;
    }

    if (courseData.value.thumbnail) {
      const tr = await uploadMultipart(`/api/courses/${encodeURIComponent(courseId)}/thumbnail/upload`, courseData.value.thumbnail);
      if (!tr.ok) {
        uploadErrors.push(`Thumbnail upload failed (${tr.status}).`);
      }
    }

    if (courseData.value.previewVideo) {
      const vr = await uploadMultipart(
        `/api/courses/${encodeURIComponent(courseId)}/preview-video/upload`,
        courseData.value.previewVideo
      );
      if (!vr.ok) {
        uploadErrors.push(`Preview video upload failed (${vr.status}).`);
      }
    }

    for (let idx = 0; idx < filledLessons.length; idx++) {
      const l = filledLessons[idx];
      const dur = (l.duration.trim() || "—").slice(0, 40);
      const lessonRes = await apiFetch(`/api/courses/${encodeURIComponent(courseId)}/lessons`, {
        method: "POST",
        body: JSON.stringify({
          title: l.title.trim(),
          duration: dur,
          description: l.description.trim(),
          sortOrder: idx,
        }),
      });
      if (!lessonRes.ok) {
        const txt = await lessonRes.text().catch(() => "");
        uploadErrors.push(`Lesson “${l.title.slice(0, 40)}” was not saved (${lessonRes.status}). ${txt.slice(0, 80)}`);
        continue;
      }
      const lessonJson = (await lessonRes.json()) as { id: string };
      const lessonId = lessonJson.id;

      if (l.videoFile) {
        const vr = await uploadMultipart(
          `/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/video/upload`,
          l.videoFile,
        );
        if (!vr.ok) {
          uploadErrors.push(`Video for lesson ${idx + 1} failed (${vr.status}).`);
        }
      }

      if (l.pdfFile) {
        const pr = await uploadMultipart(
          `/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/pdf/upload`,
          l.pdfFile,
        );
        if (!pr.ok) {
          uploadErrors.push(`PDF for lesson ${idx + 1} failed (${pr.status}).`);
        }
      }

      for (const f of l.resourceFiles) {
        const renamed = new File([f], `Lesson ${idx + 1} — ${f.name}`, {
          type: f.type || "application/octet-stream",
        });
        const rr = await uploadMultipart(`/api/courses/${encodeURIComponent(courseId)}/resources/upload`, renamed);
        if (!rr.ok) {
          uploadErrors.push(`File “${f.name}” failed (${rr.status}).`);
        }
      }
    }

    if (uploadErrors.length) {
      sessionStorage.setItem("reanot_create_upload_warn", uploadErrors.join(" "));
    }

    await router.push(`/teacher/manage-course/${encodeURIComponent(courseId)}`);
  } catch (e) {
    formError.value = e instanceof Error ? e.message : "Network error";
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
          <ArrowLeftIcon class="mr-2 h-4 w-4" /> Back to Dashboard
        </router-link>
        <h1 class="text-3xl font-bold text-gray-900">Create New Course</h1>
        <p class="mt-2 text-gray-600">Fill in the details below to create your course</p>
      </div>

      <p v-if="formError" class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{{ formError }}</p>

      <form class="space-y-8" @submit.prevent="handleSubmit">
        <div class="rounded-xl border border-gray-200 bg-white p-8">
          <h2 class="mb-6 text-xl font-bold text-gray-900">Basic Information</h2>
          <div class="space-y-6">
            <div>
              <label class="mb-2 block text-sm font-medium text-gray-700">Course Title <span class="text-red-500">*</span></label>
              <input
                v-model="courseData.title"
                type="text"
                required
                placeholder="e.g., Intro to Vue.js for Beginners"
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label class="mb-2 block text-sm font-medium text-gray-700">Subtitle</label>
              <input
                v-model="courseData.subtitle"
                type="text"
                placeholder="A brief description of what students will learn"
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label class="mb-2 block text-sm font-medium text-gray-700">Description <span class="text-red-500">*</span></label>
              <textarea
                v-model="courseData.description"
                required
                rows="6"
                placeholder="Provide a detailed description of your course..."
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label class="mb-2 block text-sm font-medium text-gray-700">
                Course Duration <span class="text-red-500">*</span>
              </label>
              <input
                v-model="courseData.duration"
                type="text"
                placeholder="e.g., 4 weeks, 10 hours, Self-paced"
                class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div class="grid gap-6 md:grid-cols-3">
              <div>
                <label class="mb-2 block text-sm font-medium text-gray-700">Category <span class="text-red-500">*</span></label>
                <select
                  v-model="courseData.category"
                  required
                  class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select category</option>
                  <option value="programming">Programming</option>
                  <option value="design">Design</option>
                  <option value="business">Business</option>
                  <option value="languages">Languages</option>
                  <option value="marketing">Marketing</option>
                  <option value="music">Music</option>
                </select>
              </div>
              <div>
                <label class="mb-2 block text-sm font-medium text-gray-700">Level <span class="text-red-500">*</span></label>
                <select
                  v-model="courseData.level"
                  required
                  class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label class="mb-2 block text-sm font-medium text-gray-700">Language <span class="text-red-500">*</span></label>
                <select
                  v-model="courseData.language"
                  required
                  class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="khmer">Khmer</option>
                  <option value="english">English</option>
                  <option value="both">Both</option>
                </select>
              </div>

              <div>
              <label class="mb-2 block text-sm font-medium text-gray-700">
                Course Type <span class="text-red-500">*</span>
              </label>
              <div class="flex gap-6">
                <label class="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    v-model="courseData.courseType"
                    value="recorded"
                    class="h-4 w-4 text-blue-600"
                  />
                  <span class="text-sm text-gray-700">🎬 Recorded Video</span>
                </label>
                <label class="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    v-model="courseData.courseType"
                    value="live"
                    class="h-4 w-4 text-blue-600"
                  />
                  <span class="text-sm text-gray-700">🔴 Live Class</span>
                </label>
              </div>
            </div>

            </div>
          </div>
        </div>

        <div class="rounded-xl border border-gray-200 bg-white p-8">
          <h2 class="mb-6 text-xl font-bold text-gray-900">Course Thumbnail</h2>
          <div class="cursor-pointer rounded-xl border-2 border-dashed border-gray-300 p-8 text-center transition-colors hover:border-blue-500">
            <ImageIcon class="mx-auto mb-4 h-12 w-12 text-gray-400" />
            <p class="mb-2 font-medium text-gray-700">Upload course cover image</p>
            <p class="mb-4 text-sm text-gray-500">PNG, JPG, WebP up to 2MB. Shown on the course page when set.</p>
            <input id="thumbnail-upload" type="file" accept="image/*" class="hidden" @change="handleThumbnail" />
            <label for="thumbnail-upload" class="inline-block cursor-pointer rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700">
              Choose File
            </label>
            <p v-if="courseData.thumbnail" class="mt-3 text-sm text-green-600">✓ {{ courseData.thumbnail.name }}</p>
          </div>
        </div>

        <!-- Preview Video Section -->
        <div class="rounded-xl border border-gray-200 bg-white p-8">
          <h2 class="mb-2 text-xl font-bold text-gray-900">Course Preview Video</h2>
          <p class="mb-6 text-sm text-gray-500">
            This short clip plays on the course listing page to attract students.
          </p>
          <div class="cursor-pointer rounded-xl border-2 border-dashed border-gray-300 p-8 text-center transition-colors hover:border-blue-500">
            <PlayCircleIcon class="mx-auto mb-4 h-12 w-12 text-gray-400" />
            <p class="mb-2 font-medium text-gray-700">Upload preview video</p>
            <p class="mb-4 text-sm text-gray-500">MP4, MOV up to 250MB. Plays as a teaser on the course card.</p>
            <input
              id="preview-video-upload"
              type="file"
              accept="video/*"
              class="hidden"
              @change="handlePreviewVideo"
            />
            <label
              for="preview-video-upload"
              class="inline-block cursor-pointer rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
            >
              Choose Video
            </label>
            <p v-if="courseData.previewVideo" class="mt-3 text-sm text-green-600">
              ✓ {{ courseData.previewVideo.name }}
            </p>
          </div>
        </div>

        <div class="rounded-xl border border-gray-200 bg-white p-8">
          <div class="mb-6 flex items-center justify-between">
            <h2 class="text-xl font-bold text-gray-900">Course Curriculum</h2>
            <button type="button" class="flex items-center rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700" @click="addLesson">
              <PlusIcon class="mr-2 h-4 w-4" /> Add Lesson
            </button>
          </div>
          <p class="mb-4 text-sm text-gray-600">Add at least one lesson with a title. Video and files upload to the server (needs MinIO running).</p>
          <div class="space-y-4">
            <div v-for="(lesson, index) in lessons" :key="lesson.id" class="rounded-lg border border-gray-200 bg-gray-50 p-6">
              <div class="mb-4 flex items-start justify-between">
                <div class="flex items-center">
                  <GripVerticalIcon class="mr-3 h-5 w-5 cursor-move text-gray-400" />
                  <span class="font-bold text-gray-900">Lesson {{ index + 1 }}</span>
                </div>
                <button v-if="lessons.length > 1" type="button" class="text-red-600 hover:text-red-700" @click="removeLesson(lesson.id)">
                  <XIcon class="h-5 w-5" />
                </button>
              </div>
              <div class="space-y-4">
                <div>
                  <label class="mb-2 block text-sm font-medium text-gray-700">Lesson Title</label>
                  <input
                    v-model="lesson.title"
                    type="text"
                    placeholder="e.g., Introduction to Vue.js"
                    class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label class="mb-2 block text-sm font-medium text-gray-700">Lesson length</label>
                  <input
                    v-model="lesson.duration"
                    type="text"
                    placeholder="e.g., 15 min or 22:15"
                    class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label class="mb-2 block text-sm font-medium text-gray-700">Lesson Description</label>
                  <textarea
                    v-model="lesson.description"
                    rows="3"
                    placeholder="Brief description of what this lesson covers..."
                    class="block w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div class="grid gap-4 md:grid-cols-2">
                  <div>
                    <label class="mb-2 block text-sm font-medium text-gray-700">Lesson video (optional)</label>
                    <div class="rounded-lg border-2 border-dashed border-gray-300 p-4 text-center transition-colors hover:border-blue-500">
                      <PlayCircleIcon class="mx-auto mb-2 h-8 w-8 text-gray-400" />
                      <input
                        :id="`video-${lesson.id}`"
                        type="file"
                        accept="video/*"
                        class="hidden"
                        @change="onLessonVideo($event, lesson)"
                      />
                      <label :for="`video-${lesson.id}`" class="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-700">Upload Video</label>
                      <p class="mt-1 text-xs text-gray-500">MP4, MOV up to ~250MB</p>
                      <p v-if="lesson.videoFile" class="mt-2 text-xs text-green-600">✓ {{ lesson.videoFile.name }}</p>
                    </div>
                  </div>
                  <div>
                    <label class="mb-2 block text-sm font-medium text-gray-700">Lesson PDF (optional)</label>
                    <div class="rounded-lg border-2 border-dashed border-gray-300 p-4 text-center transition-colors hover:border-blue-500">
                      <FileTextIcon class="mx-auto mb-2 h-8 w-8 text-gray-400" />
                      <input
                        :id="`pdf-${lesson.id}`"
                        type="file"
                        accept="application/pdf"
                        class="hidden"
                        @change="onLessonPdf($event, lesson)"
                      />
                      <label :for="`pdf-${lesson.id}`" class="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-700">Upload PDF</label>
                      <p class="mt-1 text-xs text-gray-500">PDF documents up to 50MB</p>
                      <p v-if="lesson.pdfFile" class="mt-2 text-xs text-green-600">✓ {{ lesson.pdfFile.name }}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <label class="mb-2 block text-sm font-medium text-gray-700">General Resources (optional)</label>
                  <div class="rounded-lg border-2 border-dashed border-gray-300 p-4 text-center transition-colors hover:border-blue-500">
                    <PlusIcon class="mx-auto mb-2 h-8 w-8 text-gray-400" />
                    <input
                      :id="`resources-${lesson.id}`"
                      type="file"
                      multiple
                      class="hidden"
                      @change="onLessonResources($event, lesson)"
                    />
                    <label :for="`resources-${lesson.id}`" class="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-700">Upload Files</label>
                    <p class="mt-1 text-xs text-gray-500">Additional ZIP, PDF, etc. up to 50MB each</p>
                    <p v-if="lesson.resourceFiles.length" class="mt-2 text-xs text-green-600">
                      ✓ {{ lesson.resourceFiles.length }} file(s)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="rounded-xl border border-gray-200 bg-white p-8">
          <h2 class="mb-6 text-xl font-bold text-gray-900">Pricing</h2>
          <div class="max-w-md">
            <label class="mb-2 block text-sm font-medium text-gray-700">Course Price (USD) <span class="text-red-500">*</span></label>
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
            <p class="mt-2 text-sm text-gray-500">Set to $0 for a free course</p>
          </div>
        </div>

        <div class="flex justify-end gap-4">
          <router-link to="/teacher" class="rounded-lg border border-gray-300 px-6 py-3 font-medium text-gray-700 hover:bg-gray-50">Cancel</router-link>
          <button
            type="submit"
            :disabled="submitting"
            class="rounded-lg bg-blue-600 px-6 py-3 font-bold text-white shadow-md hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {{ submitting ? "Publishing…" : "Publish Course" }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
